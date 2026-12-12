import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { investmentPlans, investments, transactions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  enrichInvestment,
  generateTxReference,
  MS_PER_DAY,
} from "@/lib/yield";
import { formatCurrency } from "@/lib/format";
import { getUserWithdrawnTodayCents } from "@/lib/portfolio";
import { markInvestmentRenewalNotificationsRead } from "@/lib/notifications";
import { safeEvaluateBadges } from "@/lib/badges";

const idSchema = z.string().uuid();
const bodySchema = z
  .object({
    mode: z.enum(["balance", "direct_withdraw"]).default("balance"),
    destination: z.string().trim().max(80).optional(),
  })
  .optional();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) {
      return NextResponse.json(
        { error: "Identifiant d'investissement invalide." },
        { status: 400 }
      );
    }

    let rawBody: unknown = undefined;
    try {
      const text = await request.text();
      if (text) rawBody = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
    }

    const parsedBody = bodySchema.safeParse(rawBody);
    const mode = parsedBody.success && parsedBody.data ? parsedBody.data.mode : "balance";
    const payoutPrefix =
      user.defaultPayoutType === "wave"
        ? "Wave Money (Démo)"
        : user.defaultPayoutType === "mobile_money"
          ? "Mobile Money"
          : user.defaultPayoutType === "card"
            ? "Carte"
            : "Banque";
    const destination =
      parsedBody.success && parsedBody.data?.destination
        ? parsedBody.data.destination
        : `${payoutPrefix} • ${user.defaultPayoutValue}`;

    const now = new Date();

    const result = await db.transaction(async (tx) => {
      const rows = await tx
        .select({
          investment: investments,
          planName: investmentPlans.name,
          planSlug: investmentPlans.slug,
          riskLevel: investmentPlans.riskLevel,
        })
        .from(investments)
        .innerJoin(investmentPlans, eq(investments.planId, investmentPlans.id))
        .where(and(eq(investments.id, id), eq(investments.userId, user.id)))
        .limit(1);

      const row = rows[0];
      if (!row) {
        return { error: "NOT_FOUND" as const };
      }

      const inv = row.investment;
      if (inv.status !== "active") {
        return { error: "INACTIVE" as const };
      }

      const remainingDays = Math.max(0, inv.durationDays - inv.daysClaimed);
      const elapsedMs = Math.max(0, now.getTime() - new Date(inv.lastClaimedAt).getTime());
      const elapsedFullDays = Math.floor(elapsedMs / MS_PER_DAY);
      const claimableDays = Math.min(elapsedFullDays, remainingDays);

      if (claimableDays <= 0) {
        return { error: "NOT_ELIGIBLE" as const };
      }

      const payoutCents = claimableDays * Number(inv.dailyPayoutCents);

      if (mode === "direct_withdraw") {
        const withdrawnToday = await getUserWithdrawnTodayCents(user.id);
        if (withdrawnToday + payoutCents > Number(user.dailyWithdrawalLimitCents)) {
          return { error: "DAILY_LIMIT" as const };
        }
      }

      const newDaysClaimed = inv.daysClaimed + claimableDays;
      const isNowCompleted = newDaysClaimed >= inv.durationDays;
      const newLastClaimedAt = isNowCompleted
        ? now
        : new Date(new Date(inv.lastClaimedAt).getTime() + claimableDays * MS_PER_DAY);

      // Optimistic lock on daysClaimed to strictly block duplicate concurrent claims
      const [updatedInv] = await tx
        .update(investments)
        .set({
          daysClaimed: newDaysClaimed,
          totalWithdrawnCents: sql`${investments.totalWithdrawnCents} + ${payoutCents}`,
          lastClaimedAt: newLastClaimedAt,
          status: isNowCompleted ? "completed" : "active",
          completedAt: isNowCompleted ? now : null,
        })
        .where(
          and(
            eq(investments.id, inv.id),
            eq(investments.userId, user.id),
            eq(investments.status, "active"),
            eq(investments.daysClaimed, inv.daysClaimed)
          )
        )
        .returning();

      if (!updatedInv) {
        return { error: "CONFLICT" as const };
      }

      const capitalReturnCents = isNowCompleted ? Number(inv.amountCents) : 0;
      const balanceDeltaCents =
        (mode === "balance" ? payoutCents : 0) + capitalReturnCents;

      let newAvailableBalanceCents = Number(user.availableBalanceCents);
      if (balanceDeltaCents > 0) {
        const [updatedUser] = await tx
          .update(users)
          .set({
            availableBalanceCents: sql`${users.availableBalanceCents} + ${balanceDeltaCents}`,
          })
          .where(eq(users.id, user.id))
          .returning({ availableBalanceCents: users.availableBalanceCents });
        newAvailableBalanceCents = Number(updatedUser.availableBalanceCents);
      }

      const dayLabel =
        claimableDays === 1
          ? `Jour ${newDaysClaimed}/${inv.durationDays}`
          : `Jours ${inv.daysClaimed + 1}–${newDaysClaimed}/${inv.durationDays}`;

      await tx.insert(transactions).values({
        userId: user.id,
        investmentId: inv.id,
        reference: generateTxReference("YLD"),
        type: "daily_yield",
        direction: "credit",
        amountCents: payoutCents,
        status: "completed",
        methodLabel: row.planName,
        description: `Gain quotidien ${dayLabel} — ${row.planName}`,
        createdAt: now,
      });

      if (mode === "direct_withdraw") {
        await tx.insert(transactions).values({
          userId: user.id,
          investmentId: inv.id,
          reference: generateTxReference("WDR"),
          type: "withdrawal",
          direction: "debit",
          amountCents: payoutCents,
          status: "completed",
          methodLabel: destination,
          description:
            user.defaultPayoutType === "wave"
              ? `Retrait Wave Money simulé (${dayLabel} — ${row.planName}) ; aucun transfert réel n'a été effectué.`
              : `Retrait quotidien direct (${dayLabel} — ${row.planName})`,
          metadata: {
            channel: user.defaultPayoutType,
            source: "daily_direct",
            planName: row.planName,
            claimableDays,
            recipientName: user.fullName,
            feesCents: 0,
            requestedAt: now.toISOString(),
            processedAt: now.toISOString(),
          },
          createdAt: new Date(now.getTime() + 50),
        });
      }

      if (isNowCompleted && capitalReturnCents > 0) {
        await tx.insert(transactions).values({
          userId: user.id,
          investmentId: inv.id,
          reference: generateTxReference("CAP"),
          type: "capital_return",
          direction: "credit",
          amountCents: capitalReturnCents,
          status: "completed",
          methodLabel: "Portefeuille FluxJour",
          description: `Remboursement intégral du capital — ${row.planName} terminé`,
          createdAt: new Date(now.getTime() + 100),
        });
      }

      return {
        payoutCents,
        claimableDays,
        isNowCompleted,
        capitalReturnCents,
        mode,
        availableBalanceCents: newAvailableBalanceCents,
        investment: enrichInvestment(
          updatedInv,
          { name: row.planName, slug: row.planSlug, riskLevel: row.riskLevel },
          now
        ),
        planName: row.planName,
      };
    });

    if (!("error" in result)) {
      try {
        await markInvestmentRenewalNotificationsRead(user.id, id);
      } catch (error) {
        console.error("markInvestmentRenewalNotificationsRead error:", error);
      }
      await safeEvaluateBadges(user.id);
    }

    if ("error" in result) {
      if (result.error === "NOT_FOUND") {
        return NextResponse.json(
          { error: "Investissement introuvable." },
          { status: 404 }
        );
      }
      if (result.error === "INACTIVE") {
        return NextResponse.json(
          { error: "Cet investissement est déjà clôturé." },
          { status: 400 }
        );
      }
      if (result.error === "DAILY_LIMIT") {
        return NextResponse.json(
          { error: "Ce retrait direct dépasserait votre plafond quotidien." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        {
          error:
            "Le prochain versement quotidien n'est pas encore disponible (cycle de 24h).",
        },
        { status: 409 }
      );
    }

    const baseMsg =
      result.mode === "direct_withdraw"
        ? user.defaultPayoutType === "wave"
          ? `Simulation Wave Money : ${formatCurrency(result.payoutCents)} de gains enregistrés. Aucun transfert réel n'a été effectué.`
          : `Retrait quotidien direct de ${formatCurrency(result.payoutCents)} envoyé vers ${destination}.`
        : `${formatCurrency(result.payoutCents)} de gain quotidien ajoutés à votre solde disponible.`;
    const extraMsg = result.isNowCompleted
      ? ` Plan arrivé à échéance : votre capital de ${formatCurrency(result.capitalReturnCents)} a été restitué.`
      : "";

    return NextResponse.json({
      ...result,
      message: `${baseMsg}${extraMsg}`,
    });
  } catch (error) {
    console.error("Claim POST error:", error);
    return NextResponse.json(
      { error: "Impossible de réclamer le gain quotidien." },
      { status: 500 }
    );
  }
}
