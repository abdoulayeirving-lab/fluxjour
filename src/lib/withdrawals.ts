import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { investmentPlans, investments, transactions, users } from "@/db/schema";
import { getUserWithdrawnTodayCents } from "@/lib/portfolio";

export type WithdrawalMethodType =
  | "wave"
  | "mobile_money"
  | "sepa"
  | "card"
  | "unknown";

export type WithdrawalStatus = "completed" | "pending" | "failed" | string;

export interface WithdrawalMetadata {
  channel?: string | null;
  source?: string | null;
  destinationMasked?: string | null;
  recipientName?: string | null;
  feesCents?: number | null;
  requestedAt?: string | null;
  processedAt?: string | null;
  planName?: string | null;
  claimableDays?: number | null;
  investmentIds?: string[] | null;
  [key: string]: unknown;
}

export interface WithdrawalDetail {
  id: string;
  reference: string;
  amountCents: number;
  amountFcfa: number;
  createdAt: string;
  status: WithdrawalStatus;
  methodLabel: string;
  description: string;
  investmentId: string | null;
  investmentPlanName: string | null;
  investmentPlanSlug: string | null;
  investmentAmountCents: number | null;
  methodType: WithdrawalMethodType;
  methodDisplayName: string;
  destination: string | null; // destination masquée si disponible
  recipientName: string | null;
  feesCents: number;
  netAmountCents: number;
  source: string; // 'external' | 'daily_direct' | ... 
  sourceLabel: string;
  metadata: WithdrawalMetadata;
  timeline: Array<{ label: string; at: string | null; done: boolean; note?: string }>;
  dayKey: string;
}

export interface WithdrawalSummary {
  withdrawnTodayCents: number;
  withdrawnThisWeekCents: number;
  withdrawnThisMonthCents: number;
  totalWithdrawnCents: number;
  withdrawalCount: number;
  withdrawalCountToday: number;
  averageWithdrawalCents: number;
  largestWithdrawalCents: number;
  feesCentsTotal: number;
  remainingDailyLimitCents: number;
  dailyWithdrawalLimitCents: number;
  minWithdrawalCents: number;
  maxWithdrawalCents: number;
  byMethod: Record<WithdrawalMethodType, number>;
  bySource: Record<string, number>;
  byStatus: Record<string, number>;
}

export const MIN_WITHDRAWAL_CENTS = 50_000; // 500 FCFA
export const MAX_WITHDRAWAL_CENTS = 50_000_000 * 100; // 50 000 000 FCFA

export const METHOD_DISPLAY_NAMES: Record<WithdrawalMethodType, string> = {
  wave: "Wave Money",
  mobile_money: "Mobile Money",
  sepa: "Virement bancaire",
  card: "Carte bancaire",
  unknown: "Autre",
};

export const SOURCE_LABELS: Record<string, string> = {
  external: "Retrait externe",
  daily_direct: "Gains quotidiens directs",
  daily_direct_grouped: "Gains quotidiens directs groupés",
  withdrawal: "Retrait externe",
  claim: "Retrait quotidien",
};

export function inferMethodType(
  methodLabel: string,
  metadata: WithdrawalMetadata = {}
): WithdrawalMethodType {
  const channel = typeof metadata.channel === "string" ? metadata.channel : "";
  const haystack = `${channel} ${methodLabel}`.toLowerCase();
  if (haystack.includes("wave")) return "wave";
  if (
    haystack.includes("mobile") ||
    haystack.includes("orange") ||
    haystack.includes("mtn") ||
    haystack.includes("moov") ||
    haystack.includes("momo")
  )
    return "mobile_money";
  if (
    haystack.includes("banque") ||
    haystack.includes("virement") ||
    haystack.includes("sepa") ||
    haystack.includes("iban") ||
    haystack.includes("rib")
  )
    return "sepa";
  if (haystack.includes("carte") || haystack.includes("card")) return "card";
  return "unknown";
}

/** Extrait la destination (masquée) située après le séparateur "•". */
export function extractDestination(methodLabel: string): string | null {
  const parts = methodLabel.split("•");
  if (parts.length < 2) return null;
  const dest = parts.slice(1).join("•").trim();
  return dest.length > 0 ? dest : null;
}

function utcDayKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

function buildTimeline(
  createdAt: Date,
  status: WithdrawalStatus,
  metadata: WithdrawalMetadata
): WithdrawalDetail["timeline"] {
  const requestedAt =
    typeof metadata.requestedAt === "string" ? metadata.requestedAt : createdAt.toISOString();
  const processedAt =
    typeof metadata.processedAt === "string" ? metadata.processedAt : createdAt.toISOString();
  const isCompleted = status === "completed";
  const isFailed = status === "failed";

  return [
    { label: "Demande reçue", at: requestedAt, done: true },
    {
      label: "Vérification du solde & des paramètres",
      at: requestedAt,
      done: true,
    },
    {
      label: isFailed ? "Transfert refusé" : "Transfert initié",
      at: processedAt,
      done: isCompleted || isFailed,
    },
    {
      label: isFailed ? "Retrait échoué" : "Retrait confirmé",
      at: processedAt,
      done: isCompleted || isFailed,
      note: status === "pending" ? "En attente" : undefined,
    },
  ];
}

function toMetadata(value: unknown): WithdrawalMetadata {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as WithdrawalMetadata;
  }
  return {};
}

export async function getWithdrawalsForUser(userId: string): Promise<{
  withdrawals: WithdrawalDetail[];
  summary: WithdrawalSummary;
}> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      transaction: transactions,
      investmentPlanName: investmentPlans.name,
      investmentPlanSlug: investmentPlans.slug,
      investmentAmountCents: investments.amountCents,
    })
    .from(transactions)
    .leftJoin(investments, eq(transactions.investmentId, investments.id))
    .leftJoin(investmentPlans, eq(investments.planId, investmentPlans.id))
    .where(and(eq(transactions.userId, userId), eq(transactions.type, "withdrawal")))
    .orderBy(desc(transactions.createdAt))
    .limit(1000);

  const [userRow] = await db
    .select({ dailyWithdrawalLimitCents: users.dailyWithdrawalLimitCents })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const withdrawnToday = await getUserWithdrawnTodayCents(userId);
  const dailyWithdrawalLimitCents = Number(userRow?.dailyWithdrawalLimitCents ?? 0);

  const details: WithdrawalDetail[] = rows.map((row) => {
    const t = row.transaction;
    const amountCents = Number(t.amountCents);
    const createdAt = new Date(t.createdAt);
    const metadata = toMetadata(t.metadata);
    const methodType = inferMethodType(t.methodLabel, metadata);
    const feesCents = Number(metadata.feesCents ?? 0) || 0;
    const source =
      typeof metadata.source === "string"
        ? metadata.source
        : t.investmentId
          ? "daily_direct"
          : "external";
    const destination =
      (typeof metadata.destinationMasked === "string" && metadata.destinationMasked) ||
      extractDestination(t.methodLabel);
    const recipientName =
      typeof metadata.recipientName === "string" ? metadata.recipientName : null;

    return {
      id: t.id,
      reference: t.reference,
      amountCents,
      amountFcfa: Math.round(amountCents / 100),
      createdAt: createdAt.toISOString(),
      status: t.status,
      methodLabel: t.methodLabel,
      description: t.description,
      investmentId: t.investmentId,
      investmentPlanName:
        row.investmentPlanName ??
        (typeof metadata.planName === "string" ? metadata.planName : null),
      investmentPlanSlug: row.investmentPlanSlug ?? null,
      investmentAmountCents:
        row.investmentAmountCents != null ? Number(row.investmentAmountCents) : null,
      methodType,
      methodDisplayName: METHOD_DISPLAY_NAMES[methodType],
      destination,
      recipientName,
      feesCents,
      netAmountCents: Math.max(0, amountCents - feesCents),
      source,
      sourceLabel: SOURCE_LABELS[source] ?? source,
      metadata,
      timeline: buildTimeline(createdAt, t.status, metadata),
      dayKey: utcDayKey(createdAt),
    };
  });

  const completed = details.filter((d) => d.status === "completed");

  const sumInPeriod = (since: Date) =>
    completed
      .filter((d) => new Date(d.createdAt).getTime() >= since.getTime())
      .reduce((sum, d) => sum + d.amountCents, 0);

  const byMethod: Record<WithdrawalMethodType, number> = {
    wave: 0,
    mobile_money: 0,
    sepa: 0,
    card: 0,
    unknown: 0,
  };
  const bySource: Record<string, number> = {};
  const byStatus: Record<string, number> = {};

  for (const d of details) {
    if (d.status === "completed") {
      byMethod[d.methodType] = (byMethod[d.methodType] ?? 0) + d.amountCents;
    }
    bySource[d.source] = (bySource[d.source] ?? 0) + d.amountCents;
    byStatus[d.status] = (byStatus[d.status] ?? 0) + 1;
  }

  const totalWithdrawnCents = completed.reduce((s, d) => s + d.amountCents, 0);

  const summary: WithdrawalSummary = {
    withdrawnTodayCents: withdrawnToday,
    withdrawnThisWeekCents: sumInPeriod(weekAgo),
    withdrawnThisMonthCents: sumInPeriod(monthAgo),
    totalWithdrawnCents,
    withdrawalCount: completed.length,
    withdrawalCountToday: completed.filter(
      (d) => new Date(d.createdAt).getTime() >= startOfDay.getTime()
    ).length,
    averageWithdrawalCents:
      completed.length > 0 ? Math.round(totalWithdrawnCents / completed.length) : 0,
    largestWithdrawalCents: completed.reduce(
      (max, d) => Math.max(max, d.amountCents),
      0
    ),
    feesCentsTotal: details.reduce((s, d) => s + d.feesCents, 0),
    remainingDailyLimitCents: Math.max(0, dailyWithdrawalLimitCents - withdrawnToday),
    dailyWithdrawalLimitCents,
    minWithdrawalCents: MIN_WITHDRAWAL_CENTS,
    maxWithdrawalCents: MAX_WITHDRAWAL_CENTS,
    byMethod,
    bySource,
    byStatus,
  };

  return { withdrawals: details, summary };
}

/** Total retiré par jour (UTC) pour construire une petite série d'activité. */
export async function getWithdrawalDailySeries(
  userId: string,
  days = 30
): Promise<Array<{ dayKey: string; amountCents: number }>> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      createdAt: transactions.createdAt,
      amountCents: transactions.amountCents,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.type, "withdrawal"),
        eq(transactions.status, "completed"),
        gte(transactions.createdAt, since)
      )
    );

  const map = new Map<string, number>();
  for (const r of rows) {
    const key = utcDayKey(new Date(r.createdAt));
    map.set(key, (map.get(key) ?? 0) + Number(r.amountCents));
  }
  return [...map.entries()].map(([dayKey, amountCents]) => ({ dayKey, amountCents }));
}

export async function countWithdrawals(userId: string): Promise<number> {
  const [row] = await db
    .select({ value: sql<number>`COUNT(*)`.mapWith(Number) })
    .from(transactions)
    .where(and(eq(transactions.userId, userId), eq(transactions.type, "withdrawal")));
  return Number(row?.value ?? 0);
}
