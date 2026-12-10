import { eq, desc, asc, and, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  investmentPlans,
  investments,
  learningProgress,
  transactions,
  type InvestmentPlan,
  type SafeUser,
} from "@/db/schema";
import { DEFAULT_PLANS, ensurePlansSeeded } from "@/db/seed-data";
import { LEARNING_ARTICLES } from "@/lib/learning";
import { enrichInvestment, MS_PER_DAY, type EnrichedInvestment } from "@/lib/yield";
import { formatShortDayFR } from "@/lib/format";
import { syncRenewalNotifications } from "@/lib/notifications";

export interface ChartPoint {
  dateKey: string;
  label: string;
  dailyYieldFcfa: number;
  cumulativeYieldFcfa: number;
  withdrawalsFcfa: number;
}

export interface SerializedTransaction {
  id: string;
  investmentId: string | null;
  reference: string;
  type: string;
  direction: "credit" | "debit";
  amountCents: number;
  status: string;
  methodLabel: string;
  description: string;
  createdAt: string;
}

export interface DailyActivity {
  dateKey: string;
  claimedCents: number;
  claimedCount: number;
  claimedInvestmentCount: number;
  withdrawalCents: number;
  withdrawalCount: number;
  investedCents: number;
  investmentCount: number;
  depositCents: number;
  depositCount: number;
  capitalReturnCents: number;
  capitalReturnCount: number;
  totalOperations: number;
  activeInvestmentsCount: number;
  claimableCount: number;
  claimableCents: number;
  renewalTargetCount: number;
  progressPercent: number;
}

export interface SerializedPlan {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  dailyRateBps: number;
  durationDays: number;
  minAmountCents: number;
  maxAmountCents: number;
  earlyExitFeeBps: number;
  riskLevel: string;
  liquidityLabel: string;
  isFeatured: boolean;
  sortOrder: number;
}

export function serializePlan(plan: InvestmentPlan): SerializedPlan {
  return {
    ...plan,
    minAmountCents: Number(plan.minAmountCents),
    maxAmountCents: Number(plan.maxAmountCents),
  };
}

export async function getPlans(): Promise<SerializedPlan[]> {
  const fallbackPlans = DEFAULT_PLANS.map((plan) => ({
    ...plan,
    id: `fallback-${plan.slug}`,
  }));

  try {
    const databasePlans = (async () => {
      await ensurePlansSeeded();
      const rows = await db
        .select()
        .from(investmentPlans)
        .orderBy(asc(investmentPlans.sortOrder));
      return rows.map(serializePlan);
    })();

    return await Promise.race([
      databasePlans,
      new Promise<SerializedPlan[]>((resolve) =>
        setTimeout(() => resolve(fallbackPlans), 1500)
      ),
    ]);
  } catch {
    return fallbackPlans;
  }
}

export interface DashboardData {
  user: Omit<SafeUser, "createdAt"> & { createdAt: string };
  summary: {
    availableBalanceCents: number;
    activeInvestedCents: number;
    totalPortfolioCents: number;
    dailyRunRateCents: number;
    claimableNowCents: number;
    claimableCount: number;
    totalYieldEarnedCents: number;
    totalWithdrawnExternalCents: number;
    withdrawnTodayCents: number;
    remainingDailyLimitCents: number;
    dailyWithdrawalLimitCents: number;
    activeInvestmentsCount: number;
    nextClaimAt: string | null;
  };
  investments: EnrichedInvestment[];
  recentTransactions: SerializedTransaction[];
  chartSeries14d: ChartPoint[];
  chartSeries30d: ChartPoint[];
  plans: SerializedPlan[];
  dailyActivity: DailyActivity;
  hasPendingTransactions: boolean;
  nextLesson: { slug: string; title: string; readingMinutes: number } | null;
  serverNow: string;
}

function buildChartSeries(
  txs: Array<{
    type: string;
    amountCents: number;
    createdAt: Date;
  }>,
  days: number,
  now: Date
): ChartPoint[] {
  const dailyYieldMap = new Map<string, number>();
  const withdrawalMap = new Map<string, number>();

  const toKey = (d: Date) =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
      d.getUTCDate()
    ).padStart(2, "0")}`;

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * MS_PER_DAY);
    const key = toKey(d);
    dailyYieldMap.set(key, 0);
    withdrawalMap.set(key, 0);
  }

  for (const tx of txs) {
    const key = toKey(new Date(tx.createdAt));
    if (tx.type === "daily_yield" && dailyYieldMap.has(key)) {
      dailyYieldMap.set(key, (dailyYieldMap.get(key) ?? 0) + Number(tx.amountCents));
    } else if (tx.type === "withdrawal" && withdrawalMap.has(key)) {
      withdrawalMap.set(key, (withdrawalMap.get(key) ?? 0) + Number(tx.amountCents));
    }
  }

  let runningCents = 0;
  const points: ChartPoint[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * MS_PER_DAY);
    const key = toKey(d);
    const yieldCents = dailyYieldMap.get(key) ?? 0;
    const withdrawCents = withdrawalMap.get(key) ?? 0;
    runningCents += yieldCents;

    points.push({
      dateKey: key,
      label: formatShortDayFR(d),
      dailyYieldFcfa: Math.round(yieldCents / 100),
      cumulativeYieldFcfa: Math.round(runningCents / 100),
      withdrawalsFcfa: Math.round(withdrawCents / 100),
    });
  }

  return points;
}

export async function getUserDashboardData(user: SafeUser): Promise<DashboardData> {
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setUTCHours(0, 0, 0, 0);

  // Notifications de renouvellement (non bloquant)
  try {
    await syncRenewalNotifications(user.id);
  } catch (error) {
    console.error("syncRenewalNotifications error:", error);
  }

  const [plans, invRows, txRows, learningRows] = await Promise.all([
    getPlans(),
    db
      .select({
        investment: investments,
        planName: investmentPlans.name,
        planSlug: investmentPlans.slug,
        riskLevel: investmentPlans.riskLevel,
      })
      .from(investments)
      .innerJoin(investmentPlans, eq(investments.planId, investmentPlans.id))
      .where(eq(investments.userId, user.id))
      .orderBy(desc(investments.startedAt)),
    db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, user.id))
      .orderBy(desc(transactions.createdAt))
      .limit(200),
    db
      .select({
        articleId: learningProgress.articleId,
        readAt: learningProgress.readAt,
        quizPassed: learningProgress.quizPassed,
      })
      .from(learningProgress)
      .where(eq(learningProgress.userId, user.id)),
  ]);

  const enrichedInvestments = invRows.map((row) =>
    enrichInvestment(
      row.investment,
      {
        name: row.planName,
        slug: row.planSlug,
        riskLevel: row.riskLevel,
      },
      now
    )
  );

  // Sort: active claimable first, then active waiting, then completed/withdrawn
  enrichedInvestments.sort((a, b) => {
    const rank = (inv: EnrichedInvestment) => {
      if (inv.status === "active" && inv.canClaim) return 0;
      if (inv.status === "active") return 1;
      return 2;
    };
    const rDiff = rank(a) - rank(b);
    if (rDiff !== 0) return rDiff;
    return new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime();
  });

  // Activité du jour : toutes les transactions du jour calendaire (UTC)
  const todayTxRows = await db
    .select()
    .from(transactions)
    .where(
      and(eq(transactions.userId, user.id), gte(transactions.createdAt, startOfDay))
    );

  const activeInvestments = enrichedInvestments.filter((i) => i.status === "active");
  const activeInvestedCents = activeInvestments.reduce((sum, i) => sum + i.amountCents, 0);
  const dailyRunRateCents = activeInvestments.reduce((sum, i) => sum + i.dailyPayoutCents, 0);
  const claimableNowCents = activeInvestments.reduce((sum, i) => sum + i.claimableAmountCents, 0);
  const claimableCount = activeInvestments.filter((i) => i.canClaim).length;

  const completedToday = (type: string) =>
    todayTxRows.filter((t) => t.type === type && t.status === "completed");
  const sumAmount = (rows: Array<{ amountCents: number }>) =>
    rows.reduce((sum, t) => sum + Number(t.amountCents), 0);

  const claimedToday = completedToday("daily_yield");
  const withdrawnTodayTxs = completedToday("withdrawal");
  const investedToday = completedToday("investment");
  const depositsToday = completedToday("deposit");
  const capitalReturnedToday = completedToday("capital_return");

  const claimedInvestmentCount = new Set(
    claimedToday
      .map((t) => t.investmentId)
      .filter((id): id is string => Boolean(id))
  ).size;

  const renewalTargetCount = claimedInvestmentCount + claimableCount;
  const progressPercent =
    renewalTargetCount > 0
      ? Math.round((claimedInvestmentCount / renewalTargetCount) * 100)
      : 0;

  const todayKey = `${startOfDay.getUTCFullYear()}-${String(
    startOfDay.getUTCMonth() + 1
  ).padStart(2, "0")}-${String(startOfDay.getUTCDate()).padStart(2, "0")}`;

  const dailyActivity: DailyActivity = {
    dateKey: todayKey,
    claimedCents: sumAmount(claimedToday),
    claimedCount: claimedToday.length,
    claimedInvestmentCount,
    withdrawalCents: sumAmount(withdrawnTodayTxs),
    withdrawalCount: withdrawnTodayTxs.length,
    investedCents: sumAmount(investedToday),
    investmentCount: investedToday.length,
    depositCents: sumAmount(depositsToday),
    depositCount: depositsToday.length,
    capitalReturnCents: sumAmount(capitalReturnedToday),
    capitalReturnCount: capitalReturnedToday.length,
    totalOperations: todayTxRows.filter((t) => t.status === "completed").length,
    activeInvestmentsCount: activeInvestments.length,
    claimableCount,
    claimableCents: claimableNowCents,
    renewalTargetCount,
    progressPercent,
  };
  const totalYieldEarnedCents = enrichedInvestments.reduce(
    (sum, i) => sum + i.totalWithdrawnCents,
    0
  );
  const learningState = new Map(
    learningRows.map((row) => [row.articleId, row])
  );
  const nextLesson =
    LEARNING_ARTICLES.find((article) => {
      const progress = learningState.get(article.slug);
      return (
        !progress?.readAt ||
        (article.quiz.length > 0 && !progress.quizPassed)
      );
    }) ?? null;

  const totalWithdrawnExternalCents = txRows
    .filter((t) => t.type === "withdrawal" && t.status === "completed")
    .reduce((sum, t) => sum + Number(t.amountCents), 0);

  const withdrawnTodayCents = txRows
    .filter(
      (t) =>
        t.type === "withdrawal" &&
        t.status === "completed" &&
        new Date(t.createdAt).getTime() >= startOfDay.getTime()
    )
    .reduce((sum, t) => sum + Number(t.amountCents), 0);

  const waitingActive = activeInvestments.filter((i) => !i.canClaim && i.remainingDays > 0);
  let nextClaimAt: string | null = null;
  if (claimableCount > 0) {
    nextClaimAt = now.toISOString();
  } else if (waitingActive.length > 0) {
    nextClaimAt = waitingActive
      .map((i) => i.nextClaimAt)
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
  }

  const dailyWithdrawalLimitCents = Number(user.dailyWithdrawalLimitCents);
  const remainingDailyLimitCents = Math.max(
    0,
    dailyWithdrawalLimitCents - withdrawnTodayCents
  );

  const serializedTxs: SerializedTransaction[] = txRows.slice(0, 8).map((t) => ({
    id: t.id,
    investmentId: t.investmentId,
    reference: t.reference,
    type: t.type,
    direction: t.direction === "credit" ? "credit" : "debit",
    amountCents: Number(t.amountCents),
    status: t.status,
    methodLabel: t.methodLabel,
    description: t.description,
    createdAt: new Date(t.createdAt).toISOString(),
  }));

  const availableBalanceCents = Number(user.availableBalanceCents);

  return {
    user: {
      ...user,
      availableBalanceCents,
      dailyWithdrawalLimitCents,
      createdAt: new Date(user.createdAt).toISOString(),
    },
    summary: {
      availableBalanceCents,
      activeInvestedCents,
      totalPortfolioCents: availableBalanceCents + activeInvestedCents + claimableNowCents,
      dailyRunRateCents,
      claimableNowCents,
      claimableCount,
      totalYieldEarnedCents,
      totalWithdrawnExternalCents,
      withdrawnTodayCents,
      remainingDailyLimitCents,
      dailyWithdrawalLimitCents,
      activeInvestmentsCount: activeInvestments.length,
      nextClaimAt,
    },
    investments: enrichedInvestments,
    recentTransactions: serializedTxs,
    chartSeries14d: buildChartSeries(txRows, 14, now),
    chartSeries30d: buildChartSeries(txRows, 30, now),
    plans,
    dailyActivity,
    hasPendingTransactions: txRows.some((transaction) => transaction.status === "pending"),
    nextLesson: nextLesson
      ? {
          slug: nextLesson.slug,
          title: nextLesson.title,
          readingMinutes: nextLesson.readingMinutes,
        }
      : null,
    serverNow: now.toISOString(),
  };
}

export async function getUserWithdrawnTodayCents(userId: string): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const rows = await db
    .select({ amountCents: transactions.amountCents })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.type, "withdrawal"),
        eq(transactions.status, "completed"),
        gte(transactions.createdAt, startOfDay)
      )
    );

  return rows.reduce((sum, r) => sum + Number(r.amountCents), 0);
}
