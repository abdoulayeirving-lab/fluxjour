"use client";

import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  CircleDashed,
  PiggyBank,
  Plus,
  Receipt,
  TrendingUp,
} from "lucide-react";
import type { DailyActivity } from "@/lib/portfolio";
import { cn, formatCurrency, formatDateFR } from "@/lib/format";

interface DailyActivityCardProps {
  activity: DailyActivity;
}

export function DailyActivityCard({ activity }: DailyActivityCardProps) {
  const nothingYet = activity.totalOperations === 0;
  const displayDate = activity.dateKey
    ? formatDateFR(`${activity.dateKey}T12:00:00Z`)
    : formatDateFR(new Date());

  const metrics = [
    {
      label: "Gains perçus",
      value: formatCurrency(activity.claimedCents),
      sub: `${activity.claimedCount} versement${activity.claimedCount > 1 ? "s" : ""}`,
      icon: TrendingUp,
      tone: "emerald" as const,
    },
    {
      label: "Retraits",
      value: formatCurrency(activity.withdrawalCents),
      sub: `${activity.withdrawalCount} retrait${activity.withdrawalCount > 1 ? "s" : ""}`,
      icon: ArrowUpRight,
      tone: "amber" as const,
    },
    {
      label: "Investissements",
      value: formatCurrency(activity.investedCents),
      sub: `${activity.investmentCount} pack${activity.investmentCount > 1 ? "s" : ""}`,
      icon: Plus,
      tone: "blue" as const,
    },
    {
      label: "Dépôts",
      value: formatCurrency(activity.depositCents),
      sub: `${activity.depositCount} dépôt${activity.depositCount > 1 ? "s" : ""}`,
      icon: ArrowDownLeft,
      tone: "slate" as const,
    },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* En-tête */}
      <div className="flex items-start gap-3 border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Mon activité du jour
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {displayDate} •{" "}
              {activity.totalOperations === 0
                ? "Aucune opération pour l'instant"
                : `${activity.totalOperations} opération${activity.totalOperations > 1 ? "s" : ""} aujourd'hui`}
            </p>
          </div>
        </div>
      </div>

      {/* Métriques du jour */}
      <div className="grid grid-cols-2 gap-px bg-slate-100 lg:grid-cols-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          const accent =
            m.tone === "emerald"
              ? "text-emerald-600"
              : m.tone === "amber"
                ? "text-amber-600"
                : m.tone === "blue"
                  ? "text-blue-600"
                  : "text-slate-500";
          return (
            <div key={m.label} className="bg-white px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {m.label}
                </p>
                <Icon className={cn("h-4 w-4", accent)} />
              </div>
              <p className="mt-2 font-num text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {m.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{m.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Bas de carte : progression + détails */}
      <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-6 sm:py-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Progression des renouvellements */}
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">
                Renouvellements du jour
              </span>
              <span className="font-num font-semibold text-slate-700">
                {activity.claimedInvestmentCount} collecté
                {activity.claimedInvestmentCount > 1 ? "s" : ""}
                {activity.claimableCount > 0
                  ? ` • ${activity.claimableCount} en attente`
                  : ""}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${activity.progressPercent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {activity.renewalTargetCount === 0
                ? "Aucun renouvellement aujourd'hui. Vos cycles de 24h s'ouvrent chaque jour."
                : `${activity.progressPercent} % des renouvellements disponibles aujourd'hui ont été collectés.`}
            </p>
          </div>

          {/* Capital rendu */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <PiggyBank className="h-4 w-4 shrink-0 text-teal-600" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">
                Capital rendu
              </p>
              <p className="mt-0.5 truncate font-num text-sm font-bold text-slate-900">
                {formatCurrency(activity.capitalReturnCents)}
              </p>
              <p className="text-[11px] text-slate-400">
                {activity.capitalReturnCount} restitution
                {activity.capitalReturnCount > 1 ? "s" : ""}
              </p>
            </div>
          </div>

          {/* Liens */}
          <div className="space-y-1.5">
            <Link
              href="/withdrawals"
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
            >
              <Receipt className="h-3.5 w-3.5" />
              Suivi détaillé des retraits →
            </Link>
            <Link
              href="/history"
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
            >
              {nothingYet ? (
                <CircleDashed className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              )}
              Historique complet →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
