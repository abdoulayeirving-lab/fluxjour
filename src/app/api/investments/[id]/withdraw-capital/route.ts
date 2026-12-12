import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { investmentPlans, investments, transactions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  computeEarlyExit,
  generateTxReference,
  MS_PER_DAY,
} from "@/lib/yield";
import { formatCurrency, formatRateBps } from "@/lib/format";
import { safeEvaluateBadges } from "@/lib/badges";

const idSchema = z.string().uuid();

export async function POST(
  _request: Request,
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

    const now = new Date();

    const result = await db.transaction(async (tx) => {
      const rows = await tx
        .select({
          investment: investments,
          planName: investmentPlans.name,
        })
        .from(investments)
        .innerJoin(investmentPlans, eq(investments.planId, investmentPlans.id))
        .where(and(eq(investments.id, id), eq(investments.userId, user.id)))
        .limit(1);

      const row = rows[0];
      if (!row) return { error: "NOT_FOUND" as const };

      const inv = row.investment;
      if (inv.status !== "active") return { error: "INACTIVE" as const };

      // Also settle any already-earned full daily payouts automatically so the user keeps them
      const remainingDays = Math.max(0, inv.durationDays - inv.daysClaimed);
      const elapsedMs = Math.max(0, now.getTime() - new Date(inv.lastClaimedAt).getTime());
      const claimableDays = Math.min(Math.floor(elapsedMs / MS_PER_DAY), remainingDays);
      const pendingYieldCents = claimableDays * Number(inv.dailyPayoutCents);

      const amountCents = Number(inv.amountCents);
      const reachedEnd = inv.daysClaimed + claimableDays >= inv.durationDays;
      const { feeCents, netCents } = reachedEnd
        ? { feeCents: 0, netCents: amountCents }
        : computeEarlyExit(amountCents, inv.earlyExitFeeBps);

      const [closedInv] = await tx
        .update(investments)
        .set({
          daysClaimed: inv.daysClaimed + claimableDays,
          totalWithdrawnCents: sql`${investments.totalWithdrawnCents} + ${pendingYieldCents}`,
          status: reachedEnd ? "completed" : "withdrawn_early",
          lastClaimedAt: now,
          completedAt: now,
        })
        .where(
          and(
            eq(investments.id, inv.id),
            eq(investments.userId, user.id),
            eq(investments.status, "active")
          )
        )
        .returning();

      if (!closedInv) return { error: "INACTIVE" as const };

      const totalCreditCents = netCents + pendingYieldCents;

      const [updatedUser] = await tx
        .update(users)
        .set({
          availableBalanceCents: sql`${users.availableBalanceCents} + ${totalCreditCents}`,
        })
        .where(eq(users.id, user.id))
        .returning({ availableBalanceCents: users.availableBalanceCents });

      if (pendingYieldCents > 0) {
        await tx.insert(transactions).values({
          userId: user.id,
          investmentId: inv.id,
          reference: generateTxReference("YLD"),
          type: "daily_yield",
          direction: "credit",
          amountCents: pendingYieldCents,
          status: "completed",
          methodLabel: row.planName,
          description: `Solde de gains acquis avant clôture (${claimableDays} j) — ${row.planName}`,
          createdAt: now,
        });
      }

      const feeText =
        feeCents > 0
          ? ` (frais anticipés ${formatRateBps(inv.earlyExitFeeBps)} : ${formatCurrency(feeCents)})`
          : " (0 % de frais)";

      await tx.insert(transactions).values({
        userId: user.id,
        investmentId: inv.id,
        reference: generateTxReference("CAP"),
        type: "capital_return",
        direction: "credit",
        amountCents: netCents,
        status: "completed",
        methodLabel: "Portefeuille FluxJour",
        description: `Retrait du capital — ${row.planName}${feeText}`,
        metadata: {
          feeCents,
          feeRateBps: feeCents > 0 ? inv.earlyExitFeeBps : 0,
          source: "capital_withdrawal",
        },
        createdAt: new Date(now.getTime() + 50),
      });

      return {
        planName: row.planName,
        netCapitalCents: netCents,
        feeCents,
        pendingYieldCents,
        totalCreditCents,
        availableBalanceCents: Number(updatedUser.availableBalanceCents),
      };
    });

    if ("error" in result) {
      return NextResponse.json(
        {
          error:
            result.error === "NOT_FOUND"
              ? "Investissement introuvable."
              : "Cet investissement est déjà clôturé.",
        },
        { status: result.error === "NOT_FOUND" ? 404 : 400 }
      );
    }

    await safeEvaluateBadges(user.id);

    const yieldMsg =
      result.pendingYieldCents > 0
        ? ` dont ${formatCurrency(result.pendingYieldCents)} de gains quotidiens acquis`
        : "";

    return NextResponse.json({
      ...result,
      message: `${formatCurrency(result.totalCreditCents)} crédités sur votre solde disponible (${formatCurrency(result.netCapitalCents)} de capital${yieldMsg}).`,
    });
  } catch (error) {
    console.error("Withdraw capital POST error:", error);
    return NextResponse.json(
      { error: "Impossible de clôturer cet investissement." },
      { status: 500 }
    );
  }
}
