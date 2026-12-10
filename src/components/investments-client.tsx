"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Clock3,
  RotateCcw,
} from "lucide-react";
import { PlatformBadge, getPlatformMeta } from "@/components/platform-badge";
import {
  ClaimYieldModal,
  EarlyExitModal,
} from "@/components/action-modals";
import {
  cn,
  formatCurrency,
  formatDateTimeFR,
  formatRateBps,
} from "@/lib/format";
import type { DashboardData } from "@/lib/portfolio";
import type { EnrichedInvestment } from "@/lib/yield";

type InvestmentFilter = "active" | "closed" | "all";

interface InvestmentsClientProps {
  investments: EnrichedInvestment[];
  defaultDestination: string;
  summary: Pick<
    DashboardData["summary"],
    | "activeInvestedCents"
    | "activeInvestmentsCount"
    | "dailyRunRateCents"
    | "claimableNowCents"
    | "claimableCount"
    | "totalYieldEarnedCents"
  >;
}

const FILTERS: Array<{ id: InvestmentFilter; label: string }> = [
  { id: "active", label: "Actifs" },
  { id: "closed", label: "Clôturés" },
  { id: "all", label: "Tous" },
];

export function InvestmentsClient({
  investments,
  defaultDestination,
  summary,
}: InvestmentsClientProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<InvestmentFilter>("active");
  const [claimTarget, setClaimTarget] = useState<{
    open: boolean;
    investment: EnrichedInvestment | null;
  }>({ open: false, investment: null });
  const [earlyExitTarget, setEarlyExitTarget] =
    useState<EnrichedInvestment | null>(null);
  const activeInvestments = investments.filter(
    (investment) => investment.status === "active"
  );
  const closedInvestments = investments.filter(
    (investment) => investment.status !== "active"
  );
  const visibleInvestments =
    filter === "active"
      ? activeInvestments
      : filter === "closed"
        ? closedInvestments
        : investments;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Mes investissements
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Suivez le capital placé, les revenus déjà reçus et les prochains
            versements.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          {summary.claimableNowCents > 0 && (
            <button
              type="button"
              onClick={() => setClaimTarget({ open: true, investment: null })}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              Encaisser les gains disponibles
            </button>
          )}
          <Link
            href="/plans"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            Découvrir les offres
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section
        aria-label="Résumé des revenus"
        className="mt-8 grid gap-3 lg:grid-cols-[1.1fr_1.9fr]"
      >
        <div className="rounded-2xl bg-slate-950 p-6 text-white sm:p-7">
          <p className="text-sm font-medium text-emerald-200">
            Revenu quotidien prévu
          </p>
          <p className="mt-3 font-num text-3xl font-semibold tracking-tight sm:text-4xl">
            +{formatCurrency(summary.dailyRunRateCents)}
          </p>
          <p className="mt-1 text-sm text-slate-300">par jour</p>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-4">
            <p className="flex items-center gap-2 text-sm text-slate-300">
              <BriefcaseBusiness
                className="h-4 w-4 text-emerald-300"
                aria-hidden="true"
              />
              {summary.activeInvestmentsCount} placement
              {summary.activeInvestmentsCount === 1 ? "" : "s"} actif
              {summary.activeInvestmentsCount === 1 ? "" : "s"}
            </p>
            <p className="text-right">
              <span className="block text-xs text-slate-400">À encaisser</span>
              <span className="font-num text-sm font-semibold text-emerald-200">
                +{formatCurrency(summary.claimableNowCents)}
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <SummaryMetric
            label="Capital actif"
            value={formatCurrency(summary.activeInvestedCents)}
          />
          <SummaryMetric
            label="Revenus déjà reçus"
            value={formatCurrency(summary.totalYieldEarnedCents)}
          />
        </div>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-950">
              Détail des placements
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Les revenus reçus sont les versements enregistrés sur chaque
              placement.
            </p>
          </div>
          <div
            className="inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1"
            role="tablist"
            aria-label="Filtrer les investissements"
          >
            {FILTERS.map((item) => {
              const count =
                item.id === "active"
                  ? activeInvestments.length
                  : item.id === "closed"
                    ? closedInvestments.length
                    : investments.length;

              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.id}
                  onClick={() => setFilter(item.id)}
                  className={cn(
                    "whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition-colors",
                    filter === item.id
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {item.label} {count}
                </button>
              );
            })}
          </div>
        </div>

        <div role="tabpanel" className="mt-4">
          {visibleInvestments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <BriefcaseBusiness className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                {filter === "closed"
                  ? "Aucun placement clôturé"
                  : filter === "active"
                    ? "Aucun placement actif"
                    : "Aucun investissement pour le moment"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Vos placements et leurs revenus apparaîtront ici dès votre
                premier investissement.
              </p>
              <Link
                href="/plans"
                className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                Voir les offres
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {visibleInvestments.map((investment) => (
                <InvestmentRow
                  key={investment.id}
                  investment={investment}
                  onClaim={() =>
                    setClaimTarget({ open: true, investment })
                  }
                  onEarlyExit={() => setEarlyExitTarget(investment)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <p className="mt-5 text-xs leading-5 text-slate-500">
        Le revenu quotidien est une estimation basée sur le taux du plan. Les
        revenus déjà reçus et ceux à encaisser reflètent les cycles enregistrés
        dans votre compte.
      </p>

      <ClaimYieldModal
        open={claimTarget.open}
        onClose={() => setClaimTarget({ open: false, investment: null })}
        investment={claimTarget.investment}
        totalAllCents={summary.claimableNowCents}
        totalAllCount={summary.claimableCount}
        defaultDestination={defaultDestination}
        onSuccess={() => router.refresh()}
      />
      <EarlyExitModal
        open={Boolean(earlyExitTarget)}
        onClose={() => setEarlyExitTarget(null)}
        investment={earlyExitTarget}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}

function SummaryMetric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col justify-center px-3 py-5 sm:px-6">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p
        className={cn(
          "mt-2 whitespace-nowrap font-num text-sm font-semibold tracking-tight sm:text-lg",
          accent ? "text-emerald-700" : "text-slate-950"
        )}
      >
        {value}
      </p>
    </div>
  );
}

function InvestmentRow({
  investment,
  onClaim,
  onEarlyExit,
}: {
  investment: EnrichedInvestment;
  onClaim: () => void;
  onEarlyExit: () => void;
}) {
  const isActive = investment.status === "active";
  const statusLabel = isActive
    ? investment.canClaim
      ? "Gain à encaisser"
      : "Actif"
    : investment.status === "completed"
      ? "Terminé"
      : "Clôturé";

  return (
    <article className="p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <PlatformBadge slug={investment.planSlug} size="md" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-slate-950">
                {investment.planName}
              </h3>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-num text-[10px] font-bold text-slate-600">
                {getPlatformMeta(investment.planSlug, investment.planName).code}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {formatRateBps(investment.dailyRateBps)} par jour ·{" "}
              {investment.durationDays} jours
            </p>
          </div>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            isActive
              ? investment.canClaim
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
              : "bg-slate-100 text-slate-600"
          )}
        >
          {statusLabel}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
        <InvestmentMetric
          label="Capital placé"
          value={formatCurrency(investment.amountCents)}
        />
        <InvestmentMetric
          label={isActive ? "Gain quotidien prévu" : "Gain quotidien du plan"}
          value={`+${formatCurrency(investment.dailyPayoutCents)}`}
          accent={isActive}
        />
        <InvestmentMetric
          label="Revenus reçus"
          value={`+${formatCurrency(investment.totalWithdrawnCents)}`}
        />
        <InvestmentMetric
          label="À encaisser"
          value={`+${formatCurrency(investment.claimableAmountCents)}`}
          accent={investment.claimableAmountCents > 0}
        />
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-600">
            Progression · jour {investment.daysClaimed}/
            {investment.durationDays}
          </span>
          <span className="font-num font-medium text-slate-500">
            {investment.progressPercent} %
          </span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label={`Progression de ${investment.planName}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={investment.progressPercent}
        >
          <div
            className={cn(
              "h-full rounded-full",
              isActive ? "bg-emerald-500" : "bg-slate-400"
            )}
            style={{ width: `${investment.progressPercent}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
        <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {isActive
          ? `Prochain versement : ${formatDateTimeFR(investment.nextClaimAt)}`
          : "Cycles de versement terminés"}
      </div>

      {isActive && (
        <div className="mt-4 flex flex-wrap gap-2">
          {investment.canClaim && (
            <button
              type="button"
              onClick={onClaim}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              Encaisser +{formatCurrency(investment.claimableAmountCents)}
            </button>
          )}
          <button
            type="button"
            onClick={onEarlyExit}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retirer le capital
          </button>
        </div>
      )}
    </article>
  );
}

function InvestmentMetric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={cn(
          "mt-1 break-words font-num text-sm font-semibold",
          accent ? "text-emerald-700" : "text-slate-900"
        )}
      >
        {value}
      </p>
    </div>
  );
}
