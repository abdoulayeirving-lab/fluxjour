import Link from "next/link";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { ArrowDownLeft, ArrowUpRight, Download, PiggyBank, ReceiptText, TrendingUp } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { isAdminUser } from "@/lib/admin";
import { getCurrentUser } from "@/lib/auth";
import {
  formatCurrency,
  formatDateFR,
  formatDateTimeFR,
  formatShortDayFR,
  formatSignedCurrency,
  TRANSACTION_TYPE_META,
} from "@/lib/format";

export const dynamic = "force-dynamic";

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getRecordedFeeCents(metadata: unknown, description: string): number {
  if (typeof metadata === "object" && metadata !== null && !Array.isArray(metadata)) {
    const data = metadata as Record<string, unknown>;
    const value = data.feeCents ?? data.feesCents;
    const feeCents = typeof value === "number" ? value : Number(value);
    if (Number.isFinite(feeCents) && feeCents > 0) return feeCents;
  }

  const legacyFee = description.match(
    /frais anticipés[^:]*:\s*([\d\s\u00a0\u202f]+)\s*FCFA/i
  );
  return legacyFee ? Number(legacyFee[1].replace(/\D/g, "")) * 100 : 0;
}

export default async function WeeklyReportPage() {
  const user = await getCurrentUser();
  const now = new Date();
  const fromDate = new Date(now);
  fromDate.setUTCHours(0, 0, 0, 0);
  fromDate.setUTCDate(fromDate.getUTCDate() - 6);

  const toDate = new Date(now);
  toDate.setUTCHours(23, 59, 59, 999);

  const rows = user
    ? await db
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.userId, user.id),
            eq(transactions.status, "completed"),
            gte(transactions.createdAt, fromDate),
            lte(transactions.createdAt, toDate)
          )
        )
        .orderBy(desc(transactions.createdAt))
        .limit(500)
    : [];

  const totals = rows.reduce(
    (result, row) => {
      const amountCents = Number(row.amountCents);
      if (row.type === "daily_yield" && row.direction === "credit") {
        result.gainsCents += amountCents;
        result.gainsCount += 1;
      }
      if (row.type === "withdrawal" && row.direction === "debit") {
        result.withdrawalsCents += amountCents;
        result.withdrawalsCount += 1;
      }
      if (row.type === "capital_return" && row.direction === "credit") {
        result.capitalReturnedCents += amountCents;
        result.capitalReturnedCount += 1;
      }
      result.feesCents += getRecordedFeeCents(row.metadata, row.description);
      return result;
    },
    {
      gainsCents: 0,
      gainsCount: 0,
      withdrawalsCents: 0,
      withdrawalsCount: 0,
      capitalReturnedCents: 0,
      capitalReturnedCount: 0,
      feesCents: 0,
    }
  );

  const dayMap = new Map<
    string,
    { gainsCents: number; withdrawalsCents: number }
  >();
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(fromDate);
    date.setUTCDate(date.getUTCDate() + offset);
    dayMap.set(toUtcDateKey(date), { gainsCents: 0, withdrawalsCents: 0 });
  }
  for (const row of rows) {
    const day = dayMap.get(toUtcDateKey(new Date(row.createdAt)));
    if (!day) continue;
    if (row.type === "daily_yield" && row.direction === "credit") {
      day.gainsCents += Number(row.amountCents);
    }
    if (row.type === "withdrawal" && row.direction === "debit") {
      day.withdrawalsCents += Number(row.amountCents);
    }
  }

  const days = [...dayMap.entries()].map(([dateKey, amounts]) => ({
    dateKey,
    ...amounts,
  }));
  const maxDailyCents = Math.max(
    1,
    ...days.map((day) => Math.max(day.gainsCents, day.withdrawalsCents))
  );
  const fromKey = toUtcDateKey(fromDate);
  const toKey = toUtcDateKey(now);
  const csvUrl = `/api/transactions?from=${fromKey}&to=${toKey}&format=csv`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader
        user={user}
        isAdmin={user ? isAdminUser(user) : false}
      />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl space-y-5 px-3.5 py-5 sm:px-6 md:space-y-6 md:py-8 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
                Mon rapport hebdomadaire
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Activité du {formatDateFR(fromDate)} au {formatDateFR(now)}.
              </p>
            </div>
            {user && (
              <a
                href={csvUrl}
                download="fluxjour-rapport-hebdomadaire.csv"
                className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 sm:self-auto"
              >
                <Download className="h-4 w-4" />
                Télécharger le relevé CSV
              </a>
            )}
          </div>

          {!user ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <h2 className="text-base font-bold text-slate-900">
                Connectez-vous pour consulter votre rapport
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Votre activité et votre relevé sont visibles uniquement dans votre compte.
              </p>
              <Link
                href="/login"
                className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Se connecter
              </Link>
            </section>
          ) : (
            <>
              <section
                aria-label="Résumé de la semaine"
                className="grid grid-cols-2 gap-3 lg:grid-cols-4"
              >
                <ReportMetric
                  label="Gains des renouvellements"
                  value={formatCurrency(totals.gainsCents)}
                  detail={`${totals.gainsCount} versement${totals.gainsCount > 1 ? "s" : ""} encaissé${totals.gainsCount > 1 ? "s" : ""}`}
                  icon={TrendingUp}
                  tone="emerald"
                />
                <ReportMetric
                  label="Retraits"
                  value={formatCurrency(totals.withdrawalsCents)}
                  detail={`${totals.withdrawalsCount} opération${totals.withdrawalsCount > 1 ? "s" : ""}`}
                  icon={ArrowUpRight}
                  tone="amber"
                />
                <ReportMetric
                  label="Capital restitué"
                  value={formatCurrency(totals.capitalReturnedCents)}
                  detail={`${totals.capitalReturnedCount} restitution${totals.capitalReturnedCount > 1 ? "s" : ""}`}
                  icon={PiggyBank}
                  tone="teal"
                />
                <ReportMetric
                  label="Frais enregistrés"
                  value={formatCurrency(totals.feesCents)}
                  detail="Frais de sortie et de retrait"
                  icon={ReceiptText}
                  tone="slate"
                />
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Gains et retraits par jour
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Montants enregistrés pendant les sept derniers jours.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                      Gains
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                      Retraits
                    </span>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-3">
                  {days.map((day) => (
                    <div
                      key={day.dateKey}
                      className="flex min-w-0 flex-col items-center gap-2"
                    >
                      <div className="flex h-32 w-full items-end justify-center gap-1 rounded-lg bg-slate-50 px-1 pb-1 sm:h-40 sm:gap-1.5 sm:px-2 sm:pb-2">
                        <div
                          aria-label={`Gains : ${formatCurrency(day.gainsCents)}`}
                          title={`Gains : ${formatCurrency(day.gainsCents)}`}
                          className="w-2.5 rounded-t-sm bg-emerald-500 sm:w-4"
                          style={{
                            height:
                              day.gainsCents > 0
                                ? `${Math.max(4, (day.gainsCents / maxDailyCents) * 100)}%`
                                : "2px",
                          }}
                        />
                        <div
                          aria-label={`Retraits : ${formatCurrency(day.withdrawalsCents)}`}
                          title={`Retraits : ${formatCurrency(day.withdrawalsCents)}`}
                          className="w-2.5 rounded-t-sm bg-amber-400 sm:w-4"
                          style={{
                            height:
                              day.withdrawalsCents > 0
                                ? `${Math.max(4, (day.withdrawalsCents / maxDailyCents) * 100)}%`
                                : "2px",
                          }}
                        />
                      </div>
                      <span className="truncate text-[10px] font-medium text-slate-500 sm:text-xs">
                        {formatShortDayFR(new Date(`${day.dateKey}T12:00:00Z`))}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Opérations de la semaine
                  </h2>
                </div>
                {rows.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-slate-500 sm:px-6">
                    Aucune opération terminée sur cette période.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {rows.slice(0, 8).map((row) => (
                      <li
                        key={row.id}
                        className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {row.description || TRANSACTION_TYPE_META[row.type]?.label || row.type}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatDateTimeFR(row.createdAt)} ·{" "}
                            {TRANSACTION_TYPE_META[row.type]?.label ?? row.type}
                          </p>
                        </div>
                        <span className="shrink-0 font-num text-sm font-semibold text-slate-900">
                          {formatSignedCurrency(Number(row.amountCents), row.direction === "credit" ? "credit" : "debit")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="border-t border-slate-100 px-4 py-3 sm:px-6">
                  <Link
                    href="/history"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <ArrowDownLeft className="h-4 w-4" />
                    Ouvrir l&apos;historique complet
                  </Link>
                </div>
              </section>
              <p className="text-xs leading-relaxed text-slate-500">
                Ce rapport récapitule les opérations enregistrées ; il ne constitue pas une projection de rendement.
              </p>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function ReportMetric({
  label,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof TrendingUp;
  tone: "emerald" | "amber" | "teal" | "slate";
}) {
  const iconTone = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    teal: "bg-teal-50 text-teal-700",
    slate: "bg-slate-100 text-slate-600",
  }[tone];

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-slate-500 sm:text-xs">
          {label}
        </p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconTone}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 truncate font-num text-base font-bold text-slate-900 sm:text-xl">
        {value}
      </p>
      <p className="mt-1 truncate text-[10px] text-slate-500 sm:text-xs">
        {detail}
      </p>
    </div>
  );
}
