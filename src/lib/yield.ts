import crypto from "crypto";
import type { Investment, InvestmentPlan } from "@/db/schema";

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function computeDailyPayoutCents(
  amountCents: number,
  dailyRateBps: number
): number {
  // Arrondi au franc CFA entier le plus proche (stocké × 100)
  return Math.round((amountCents * dailyRateBps) / 1_000_000) * 100;
}

export function computePlanProjection(
  amountCents: number,
  dailyRateBps: number,
  durationDays: number
) {
  const dailyPayoutCents = computeDailyPayoutCents(amountCents, dailyRateBps);
  const weeklyPayoutCents = dailyPayoutCents * Math.min(7, durationDays);
  const totalYieldCents = dailyPayoutCents * durationDays;
  const totalReturnCents = amountCents + totalYieldCents;
  const totalRateBps = dailyRateBps * durationDays;

  return {
    dailyPayoutCents,
    weeklyPayoutCents,
    totalYieldCents,
    totalReturnCents,
    totalRateBps,
  };
}

export interface EnrichedInvestment {
  id: string;
  planId: string;
  planName: string;
  planSlug: string;
  riskLevel: string;
  amountCents: number;
  dailyRateBps: number;
  dailyPayoutCents: number;
  durationDays: number;
  earlyExitFeeBps: number;
  daysClaimed: number;
  remainingDays: number;
  totalWithdrawnCents: number;
  totalExpectedYieldCents: number;
  status: string;
  startedAt: string;
  lastClaimedAt: string;
  completedAt: string | null;
  claimableDays: number;
  claimableAmountCents: number;
  canClaim: boolean;
  nextClaimAt: string;
  progressPercent: number;
  earlyExitFeeCents: number;
  earlyExitNetCents: number;
}

export function computeEarlyExit(amountCents: number, earlyExitFeeBps: number) {
  const feeCents = Math.round((amountCents * earlyExitFeeBps) / 1_000_000) * 100;
  const netCents = Math.max(0, amountCents - feeCents);
  return { feeCents, netCents };
}

export function enrichInvestment(
  inv: Investment,
  plan: Pick<InvestmentPlan, "name" | "slug" | "riskLevel">,
  now: Date = new Date()
): EnrichedInvestment {
  const remainingDays = Math.max(0, inv.durationDays - inv.daysClaimed);
  const lastClaimedMs = new Date(inv.lastClaimedAt).getTime();
  const elapsedMs = Math.max(0, now.getTime() - lastClaimedMs);
  const elapsedFullDays = Math.floor(elapsedMs / MS_PER_DAY);

  const claimableDays =
    inv.status === "active" ? Math.min(elapsedFullDays, remainingDays) : 0;
  const claimableAmountCents = claimableDays * Number(inv.dailyPayoutCents);
  const canClaim = inv.status === "active" && claimableDays > 0;

  const nextClaimAtDate =
    inv.status !== "active" || remainingDays === 0
      ? now
      : canClaim
        ? now
        : new Date(lastClaimedMs + MS_PER_DAY);

  const progressPercent =
    inv.durationDays > 0
      ? Math.min(100, Math.round((inv.daysClaimed / inv.durationDays) * 100))
      : 100;

  const { feeCents, netCents } = computeEarlyExit(
    Number(inv.amountCents),
    inv.earlyExitFeeBps
  );

  return {
    id: inv.id,
    planId: inv.planId,
    planName: plan.name,
    planSlug: plan.slug,
    riskLevel: plan.riskLevel,
    amountCents: Number(inv.amountCents),
    dailyRateBps: inv.dailyRateBps,
    dailyPayoutCents: Number(inv.dailyPayoutCents),
    durationDays: inv.durationDays,
    earlyExitFeeBps: inv.earlyExitFeeBps,
    daysClaimed: inv.daysClaimed,
    remainingDays,
    totalWithdrawnCents: Number(inv.totalWithdrawnCents),
    totalExpectedYieldCents: Number(inv.dailyPayoutCents) * inv.durationDays,
    status: inv.status,
    startedAt: new Date(inv.startedAt).toISOString(),
    lastClaimedAt: new Date(inv.lastClaimedAt).toISOString(),
    completedAt: inv.completedAt ? new Date(inv.completedAt).toISOString() : null,
    claimableDays,
    claimableAmountCents,
    canClaim,
    nextClaimAt: nextClaimAtDate.toISOString(),
    progressPercent,
    earlyExitFeeCents: feeCents,
    earlyExitNetCents: netCents,
  };
}

export function generateTxReference(prefix = "FJ"): string {
  const year = new Date().getUTCFullYear();
  const code = crypto.randomBytes(3).toString("hex").toUpperCase();
  const suffix = Math.floor(10 + Math.random() * 90);
  return `${prefix}-${year}-${code}${suffix}`;
}
