import { NextResponse } from "next/server";
import { z } from "zod";
import { and, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { investmentPlans, investments, transactions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  computeDailyPayoutCents,
  enrichInvestment,
  generateTxReference,
} from "@/lib/yield";
import { formatCurrency } from "@/lib/format";
import { safeEvaluateBadges } from "@/lib/badges";
import { REFERRAL_REWARD_CENTS } from "@/lib/referrals";

export const dynamic = "force-dynamic";

const MAX_PACK_QTY = 10;

const createInvestmentSchema = z.object({
  planId: z.string().uuid("Identifiant de pack invalide."),
  quantity: z
    .number({ message: "Quantité invalide." })
    .int("La quantité doit être un entier.")
    .min(1, "La quantité minimum est de 1 pack.")
    .max(MAX_PACK_QTY, `Maximum ${MAX_PACK_QTY} packs par souscription.`)
    .optional(),
  amountFcfa: z
    .number({ message: "Veuillez saisir un montant valide en FCFA." })
    .finite()
    .positive("Le montant doit être positif.")
    .optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const now = new Date();
    const rows = await db
      .select({
        investment: investments,
        planName: investmentPlans.name,
        planSlug: investmentPlans.slug,
        riskLevel: investmentPlans.riskLevel,
      })
      .from(investments)
      .innerJoin(investmentPlans, eq(investments.planId, investmentPlans.id))
      .where(eq(investments.userId, user.id))
      .orderBy(desc(investments.startedAt));

    const data = rows.map((r) =>
      enrichInvestment(
        r.investment,
        { name: r.planName, slug: r.planSlug, riskLevel: r.riskLevel },
        now
      )
    );

    return NextResponse.json({ investments: data, serverNow: now.toISOString() });
  } catch (error) {
    console.error("Investments GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger vos investissements." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const rawAmount = body?.amountFcfa ?? body?.amountEur;
    const parsed = createInvestmentSchema.safeParse({
      planId: body?.planId,
      quantity:
        body?.quantity !== undefined ? Number(body.quantity) : undefined,
      amountFcfa:
        rawAmount === undefined
          ? undefined
          : typeof rawAmount === "string"
            ? Number(rawAmount.replace(/\s+/g, "").replace(",", "."))
            : rawAmount,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Paramètres invalides." },
        { status: 400 }
      );
    }

    const { planId, quantity, amountFcfa } = parsed.data;

    const [plan] = await db
      .select()
      .from(investmentPlans)
      .where(eq(investmentPlans.id, planId))
      .limit(1);

    if (!plan) {
      return NextResponse.json(
        { error: "Ce pack d'investissement est introuvable." },
        { status: 404 }
      );
    }

    const unitCents = Number(plan.minAmountCents);
    const maxCents = Number(plan.maxAmountCents);
    const isFixedPack = unitCents === maxCents;

    let amountCents: number;
    let packCount = 1;

    if (isFixedPack) {
      if (quantity !== undefined) {
        packCount = quantity;
        amountCents = unitCents * packCount;
      } else if (amountFcfa !== undefined) {
        const requestedCents = Math.round(amountFcfa) * 100;
        const ratio = requestedCents / unitCents;
        if (!Number.isInteger(ratio) || ratio < 1 || ratio > MAX_PACK_QTY) {
          return NextResponse.json(
            {
              error: `Le pack ${plan.name} coûte ${formatCurrency(unitCents)} (1 à ${MAX_PACK_QTY} packs par achat).`,
            },
            { status: 400 }
          );
        }
        packCount = ratio;
        amountCents = requestedCents;
      } else {
        packCount = 1;
        amountCents = unitCents;
      }
    } else {
      if (amountFcfa === undefined) {
        return NextResponse.json(
          { error: "Veuillez saisir un montant valide en FCFA." },
          { status: 400 }
        );
      }
      amountCents = Math.round(amountFcfa) * 100;
      if (amountCents < unitCents) {
        return NextResponse.json(
          {
            error: `Le montant minimum pour ${plan.name} est de ${formatCurrency(unitCents)}.`,
          },
          { status: 400 }
        );
      }
      if (amountCents > maxCents) {
        return NextResponse.json(
          {
            error: `Le montant maximum pour ${plan.name} est de ${formatCurrency(maxCents)}.`,
          },
          { status: 400 }
        );
      }
    }

    const dailyPayoutCents = computeDailyPayoutCents(
      amountCents,
      plan.dailyRateBps
    );
    const now = new Date();

    const outcome = await db.transaction(async (tx) => {
      const [debitedUser] = await tx
        .update(users)
        .set({
          availableBalanceCents: sql`${users.availableBalanceCents} - ${amountCents}`,
        })
        .where(
          and(
            eq(users.id, user.id),
            gte(users.availableBalanceCents, amountCents)
          )
        )
        .returning({ availableBalanceCents: users.availableBalanceCents });

      if (!debitedUser) {
        return { error: "INSUFFICIENT_BALANCE" as const };
      }

      const [createdInv] = await tx
        .insert(investments)
        .values({
          userId: user.id,
          planId: plan.id,
          amountCents,
          dailyRateBps: plan.dailyRateBps,
          dailyPayoutCents,
          durationDays: plan.durationDays,
          earlyExitFeeBps: plan.earlyExitFeeBps,
          daysClaimed: 0,
          totalWithdrawnCents: 0,
          status: "active",
          startedAt: now,
          lastClaimedAt: now,
        })
        .returning();

      await tx.insert(transactions).values({
        userId: user.id,
        investmentId: createdInv.id,
        reference: generateTxReference("INV"),
        type: "investment",
        direction: "debit",
        amountCents,
        status: "completed",
        methodLabel: "Portefeuille FluxJour",
        description:
          packCount > 1
            ? `${packCount}× Pack ${plan.name} (${plan.durationDays} jours • +${formatCurrency(dailyPayoutCents)}/jour)`
            : `Pack ${plan.name} — ${formatCurrency(amountCents)} (${plan.durationDays} jours • +${formatCurrency(dailyPayoutCents)}/jour)`,
        createdAt: now,
      });

      const [investor] = await tx
        .select({
          referredByUserId: users.referredByUserId,
          referralRewardedAt: users.referralRewardedAt,
        })
        .from(users)
        .where(eq(users.id, user.id))
        .for("update");

      let availableBalanceCents = Number(debitedUser.availableBalanceCents);
      let referralRewardCents = 0;

      if (investor?.referredByUserId && !investor.referralRewardedAt) {
        const [referrer] = await tx
          .update(users)
          .set({
            availableBalanceCents: sql`${users.availableBalanceCents} + ${REFERRAL_REWARD_CENTS}`,
          })
          .where(
            and(
              eq(users.id, investor.referredByUserId),
              inArray(users.role, ["user", "admin"]),
              eq(users.status, "active")
            )
          )
          .returning({ id: users.id });

        if (referrer) {
          const [rewardedInvestor] = await tx
            .update(users)
            .set({
              availableBalanceCents: sql`${users.availableBalanceCents} + ${REFERRAL_REWARD_CENTS}`,
              referralRewardedAt: now,
            })
            .where(
              and(eq(users.id, user.id), isNull(users.referralRewardedAt))
            )
            .returning({
              availableBalanceCents: users.availableBalanceCents,
            });

          if (!rewardedInvestor) {
            throw new Error("Referral reward was already processed.");
          }

          await tx.insert(transactions).values([
            {
              userId: user.id,
              reference: generateTxReference("REF"),
              type: "referral_bonus",
              direction: "credit",
              amountCents: REFERRAL_REWARD_CENTS,
              status: "completed",
              methodLabel: "Parrainage FluxJour",
              description: "Prime reçue après votre premier investissement",
              metadata: { referrerUserId: referrer.id },
              createdAt: now,
            },
            {
              userId: referrer.id,
              reference: generateTxReference("REF"),
              type: "referral_bonus",
              direction: "credit",
              amountCents: REFERRAL_REWARD_CENTS,
              status: "completed",
              methodLabel: "Parrainage FluxJour",
              description: "Prime de parrainage après le premier investissement du filleul",
              metadata: { referredUserId: user.id },
              createdAt: now,
            },
          ]);

          availableBalanceCents = Number(
            rewardedInvestor.availableBalanceCents
          );
          referralRewardCents = REFERRAL_REWARD_CENTS;
        }
      }

      return {
        availableBalanceCents,
        referralRewardCents,
        investment: enrichInvestment(
          createdInv,
          { name: plan.name, slug: plan.slug, riskLevel: plan.riskLevel },
          now
        ),
      };
    });

    if ("error" in outcome) {
      return NextResponse.json(
        {
          error:
            "Solde disponible insuffisant. Veuillez déposer des fonds sur votre portefeuille avant d'investir.",
        },
        { status: 400 }
      );
    }

    await safeEvaluateBadges(user.id);

    return NextResponse.json(
      {
        ...outcome,
        message: `Investissement de ${formatCurrency(amountCents)} activé sur ${plan.name}. Premier retrait quotidien de ${formatCurrency(dailyPayoutCents)} disponible dans 24h.${outcome.referralRewardCents ? ` Prime de parrainage de ${formatCurrency(outcome.referralRewardCents)} créditée à vous et à votre parrain.` : ""}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Investments POST error:", error);
    return NextResponse.json(
      { error: "Impossible de créer l'investissement." },
      { status: 500 }
    );
  }
}
