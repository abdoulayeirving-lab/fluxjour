import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { investmentPlans, investments, transactions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { generateTxReference, MS_PER_DAY } from "@/lib/yield";
import { formatCurrency } from "@/lib/format";
import { getUserWithdrawnTodayCents } from "@/lib/portfolio";
import { markAllRenewalNotificationsRead } from "@/lib/notifications";
import { safeEvaluateBadges } from "@/lib/badges";

const claimAllSchema = z
  .object({
    mode: z.enum(["balance", "direct_withdraw"]).default("balance"),
    destination: z.string().trim().max(80).optional(),
  })
  .optional();

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    let rawBody: unknown = undefined;
    try {
      const text = await request.text();
      if (text) rawBody = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
    }

    const parsed = claimAllSchema.safeParse(rawBody);
    const mode = parsed.success && parsed.data ? parsed.data.mode : "balance";
    const payoutPrefix =
      user.defaultPayoutType === "wave"
        ? "Wave Money (Démo)"
        : user.defaultPayoutType === "mobile_money"
          ? "Mobile Money"
          : user.defaultPayoutType === "card"
            ? "Carte"
            : "Banque";
    const destination =
      parsed.success && parsed.data?.destination
        ? parsed.data.destination
        : `${payoutPrefix} • ${user.defaultPayoutValue}`;

    const now = new Date();

    const result = await db.transaction(async (tx) => {
      const activeRows = await tx
        .select({
          investment: investments,
          planName: investmentPlans.name,
        })
        .from(investments)
        .innerJoin(investmentPlans, eq(investments.planId, investmentPlans.id))
        .where(and(eq(investments.userId, user.id), eq(investments.status, "active")));

      let totalPayoutCents = 0;
      let totalCapitalReturnedCents = 0;
      let claimedPlansCount = 0;
      let completedPlansCount = 0;

      const eligibleItems: Array<{
        inv: (typeof activeRows)[number]["investment"];
        planName: string;
        claimableDays: number;
        payoutCents: number;
        newDaysClaimed: number;
        isNowCompleted: boolean;
      }> = [];

      for (const row of activeRows) {
        const inv = row.investment;
        const remainingDays = Math.max(0, inv.durationDays - inv.daysClaimed);
        const elapsedMs = Math.max(0, now.getTime() - new Date(inv.lastClaimedAt).getTime());
        const claimableDays = Math.min(Math.floor(elapsedMs / MS_PER_DAY), remainingDays);
        if (claimableDays > 0) {
          const payoutCents = claimableDays * Number(inv.dailyPayoutCents);
          const newDaysClaimed = inv.daysClaimed + claimableDays;
          eligibleItems.push({
            inv,
            planName: row.planName,
            claimableDays,
            payoutCents,
            newDaysClaimed,
            isNowCompleted: newDaysClaimed >= inv.durationDays,
          });
        }
      }

      if (eligibleItems.length === 0) {
        return { error: "NONE_ELIGIBLE" as const };
      }

      const plannedPayoutTotal = eligibleItems.reduce((s, i) => s + i.payoutCents, 0);
      if (mode === "direct_withdraw") {
        const withdrawnToday = await getUserWithdrawnTodayCents(user.id);
        if (withdrawnToday + plannedPayoutTotal > Number(user.dailyWithdrawalLimitCents)) {
          return { error: "DAILY_LIMIT" as const };
        }
      }

      for (const item of eligibleItems) {
        const newLastClaimedAt = item.isNowCompleted
          ? now
          : new Date(
              new Date(item.inv.lastClaimedAt).getTime() +
                item.claimableDays * MS_PER_DAY
            );

        const [updated] = await tx
          .update(investments)
          .set({
            daysClaimed: item.newDaysClaimed,
            totalWithdrawnCents: sql`${investments.totalWithdrawnCents} + ${item.payoutCents}`,
            lastClaimedAt: newLastClaimedAt,
            status: item.isNowCompleted ? "completed" : "active",
            completedAt: item.isNowCompleted ? now : null,
          })
          .where(
            and(
              eq(investments.id, item.inv.id),
              eq(investments.status, "active"),
              eq(investments.daysClaimed, item.inv.daysClaimed)
            )
          )
          .returning();

        if (!updated) continue;

        claimedPlansCount += 1;
        totalPayoutCents += item.payoutCents;

        const dayLabel =
          item.claimableDays === 1
            ? `Jour ${item.newDaysClaimed}/${item.inv.durationDays}`
            : `Jours ${item.inv.daysClaimed + 1}–${item.newDaysClaimed}/${item.inv.durationDays}`;

        await tx.insert(transactions).values({
          userId: user.id,
          investmentId: item.inv.id,
          reference: generateTxReference("YLD"),
          type: "daily_yield",
          direction: "credit",
          amountCents: item.payoutCents,
          status: "completed",
          methodLabel: item.planName,
          description: `Gain quotidien ${dayLabel} — ${item.planName}`,
          createdAt: now,
        });

        if (item.isNowCompleted) {
          const cap = Number(item.inv.amountCents);
          completedPlansCount += 1;
          totalCapitalReturnedCents += cap;
          await tx.insert(transactions).values({
            userId: user.id,
            investmentId: item.inv.id,
            reference: generateTxReference("CAP"),
            type: "capital_return",
            direction: "credit",
            amountCents: cap,
            status: "completed",
            methodLabel: "Portefeuille FluxJour",
            description: `Remboursement intégral du capital — ${item.planName} terminé`,
            createdAt: new Date(now.getTime() + 80),
          });
        }
      }

      if (claimedPlansCount === 0) {
        return { error: "NONE_ELIGIBLE" as const };
      }

      if (mode === "direct_withdraw") {
        await tx.insert(transactions).values({
          userId: user.id,
          reference: generateTxReference("WDR"),
          type: "withdrawal",
          direction: "debit",
          amountCents: totalPayoutCents,
          status: "completed",
          methodLabel: destination,
          description:
            user.defaultPayoutType === "wave"
              ? `Retrait Wave Money simulé (${claimedPlansCount} plan${claimedPlansCount > 1 ? "s" : ""}) ; aucun transfert réel n'a été effectué.`
              : `Retrait quotidien direct (${claimedPlansCount} plan${claimedPlansCount > 1 ? "s" : ""})`,
          metadata: {
            channel: user.defaultPayoutType,
            source: "daily_direct_grouped",
            recipientName: user.fullName,
            feesCents: 0,
            requestedAt: now.toISOString(),
            processedAt: now.toISOString(),
          },
          createdAt: new Date(now.getTime() + 40),
        });
      }

      const balanceDelta =
        (mode === "balance" ? totalPayoutCents : 0) + totalCapitalReturnedCents;

      let availableBalanceCents = Number(user.availableBalanceCents);
      if (balanceDelta > 0) {
        const [updatedUser] = await tx
          .update(users)
          .set({
            availableBalanceCents: sql`${users.availableBalanceCents} + ${balanceDelta}`,
          })
          .where(eq(users.id, user.id))
          .returning({ availableBalanceCents: users.availableBalanceCents });
        availableBalanceCents = Number(updatedUser.availableBalanceCents);
      }

      return {
        totalPayoutCents,
        totalCapitalReturnedCents,
        claimedPlansCount,
        completedPlansCount,
        availableBalanceCents,
      };
    });

    if (!("error" in result)) {
      try {
        await markAllRenewalNotificationsRead(user.id);
      } catch (error) {
        console.error("markAllRenewalNotificationsRead error:", error);
      }
      await safeEvaluateBadges(user.id);
    }

    if ("error" in result) {
      if (result.error === "DAILY_LIMIT") {
        return NextResponse.json(
          { error: "Le retrait direct groupé dépasserait votre plafond quotidien." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Aucun gain quotidien n'est encore prêt à être retiré." },
        { status: 409 }
      );
    }

    const base =
      mode === "direct_withdraw"
        ? user.defaultPayoutType === "wave"
          ? `Simulation Wave Money : ${formatCurrency(result.totalPayoutCents)} de gains enregistrés. Aucun transfert réel n'a été effectué.`
          : `Retrait quotidien de ${formatCurrency(result.totalPayoutCents)} effectué (${result.claimedPlansCount} plan${result.claimedPlansCount > 1 ? "s" : ""}).`
        : `${formatCurrency(result.totalPayoutCents)} collectés sur ${result.claimedPlansCount} plan${result.claimedPlansCount > 1 ? "s" : ""} et ajoutés à votre solde.`;
    const extra =
      result.completedPlansCount > 0
        ? ` ${formatCurrency(result.totalCapitalReturnedCents)} de capital arrivé à terme restitué.`
        : "";

    return NextResponse.json({
      ...result,
      message: `${base}${extra}`,
    });
  } catch (error) {
    console.error("Claim-all POST error:", error);
    return NextResponse.json(
      { error: "Impossible de collecter les gains quotidiens." },
      { status: 500 }
    );
  }
}
