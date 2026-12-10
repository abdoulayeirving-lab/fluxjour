"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock,
  FastForward,
  FileText,
  Loader2,
  Plus,
  RotateCcw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { DashboardData } from "@/lib/portfolio";
import type { EnrichedInvestment } from "@/lib/yield";
import {
  cn,
  formatCountdown,
  formatCurrency,
  formatDateTimeFR,
  formatRateBps,
  formatSignedCurrency,
  TRANSACTION_TYPE_META,
} from "@/lib/format";
import { EarningsChart } from "@/components/earnings-chart";
import { DailyActivityCard } from "@/components/daily-activity-card";
import {
  ClaimYieldModal,
  DepositModal,
  EarlyExitModal,
  InvestModal,
  WithdrawModal,
} from "@/components/action-modals";
import { useToast } from "@/components/toast-provider";
import { getPlatformMeta, PlatformBadge } from "@/components/platform-badge";

interface DashboardClientProps {
  initialData: DashboardData;
}

export function DashboardClient({ initialData }: DashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { notify } = useToast();

  const [data, setData] = useState<DashboardData>(initialData);
  const [filter, setFilter] = useState<"active" | "closed" | "all">("active");
  const [nowMs, setNowMs] = useState(() => new Date(initialData.serverNow).getTime());
  const [simulating, setSimulating] = useState(false);

  const initialPlanParam = searchParams.get("investPlan");
  const initialQtyParam = searchParams.get("qty");

  // Modals state
  const [depositOpen, setDepositOpen] = useState(false);
  const [investOpen, setInvestOpen] = useState(() => Boolean(initialPlanParam));
  const [investPreselect, setInvestPreselect] = useState<{
    planId?: string;
    quantity?: number;
  }>(() =>
    initialPlanParam
      ? {
          planId: initialPlanParam,
          quantity: initialQtyParam ? Number(initialQtyParam) : 1,
        }
      : {}
  );
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [claimTarget, setClaimTarget] = useState<{
    open: boolean;
    investment: EnrichedInvestment | null;
  }>({ open: false, investment: null });
  const [earlyExitTarget, setEarlyExitTarget] = useState<EnrichedInvestment | null>(
    null
  );

  // Live 1-second countdown clock synced to serverNow
  useEffect(() => {
    const id = setInterval(() => {
      setNowMs((prev) => prev + 1000);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Clean URL query params once consumed on initial render
  useEffect(() => {
    if (initialPlanParam) {
      router.replace("/dashboard", { scroll: false });
    }
  }, [initialPlanParam, router]);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.ok) {
        const next: DashboardData = await res.json();
        setData(next);
        setNowMs(new Date(next.serverNow).getTime());
        router.refresh();
      }
    } catch {
      notify("Impossible d'actualiser les données.", "error");
    }
  }, [router, notify]);

  async function handleSimulateDay() {
    setSimulating(true);
    try {
      const res = await fetch("/api/investments/simulate-day", {
        method: "POST",
      });
      const payload = await res.json();
      if (!res.ok) {
        notify(payload.error ?? "Action impossible.", "error");
        return;
      }
      notify(payload.message, "info", "Cycle +24h simulé");
      await refreshData();
    } catch {
      notify("Erreur réseau lors de la simulation.", "error");
    } finally {
      setSimulating(false);
    }
  }

  const { user, summary, investments, recentTransactions, plans } = data;
  const firstName = user.fullName.split(" ")[0];
  const payoutPrefix =
    user.defaultPayoutType === "wave"
      ? "Wave Money (Démo)"
      : user.defaultPayoutType === "mobile_money"
        ? "Mobile Money"
        : user.defaultPayoutType === "card"
          ? "Carte"
          : "Banque";
  const defaultDest =
    user.defaultPayoutValue && user.defaultPayoutValue !== "Non renseigné"
      ? `${payoutPrefix} • ${user.defaultPayoutValue}`
      : "Mobile Money principal";

  const filteredInvestments = investments.filter((inv) => {
    if (filter === "active") return inv.status === "active";
    if (filter === "closed") return inv.status !== "active";
    return true;
  });

  const activeCount = investments.filter((i) => i.status === "active").length;
  const closedCount = investments.length - activeCount;
  const nextAction =
    summary.claimableNowCents > 0
      ? {
          kind: "claim" as const,
          title: "Vérifier le retrait disponible",
          description: `${summary.claimableCount} versement${summary.claimableCount > 1 ? "s sont" : " est"} disponible${summary.claimableCount > 1 ? "s" : ""}.`,
          label: "Voir les options de retrait",
        }
      : data.hasPendingTransactions
        ? {
            kind: "link" as const,
            href: "/history",
            title: "Vérifier l’état d’une transaction",
            description: "Une opération est en attente. Consultez son statut dans votre historique.",
            label: "Consulter l’historique",
          }
        : summary.activeInvestmentsCount > 0 && summary.nextClaimAt
          ? {
              kind: "link" as const,
              href: "/dashboard#active-investments",
              title: "Consulter la prochaine échéance",
              description: `Prochain renouvellement : ${formatDateTimeFR(summary.nextClaimAt)}.`,
              label: "Voir mes échéances",
            }
          : data.nextLesson
            ? {
                kind: "link" as const,
                href: `/apprentissage/${data.nextLesson.slug}`,
                title: data.nextLesson.title,
                description: `Une leçon de ${data.nextLesson.readingMinutes} minute${data.nextLesson.readingMinutes > 1 ? "s" : ""} pour mieux comprendre votre activité.`,
                label: "Suivre cette leçon",
              }
            : {
                kind: "link" as const,
                href: "/weekly-report",
                title: "Consulter votre rapport hebdomadaire",
                description: "Retrouvez vos gains, retraits, renouvellements et frais enregistrés.",
                label: "Voir le rapport",
              };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3.5 py-4 sm:px-6 md:space-y-6 md:py-8 lg:px-8">
      {/* Mobile Native Wallet Hero Card */}
      <section className="rounded-3xl bg-slate-900 p-5 text-white shadow-lg shadow-slate-900/15 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-300">
            Bonjour, <span className="font-semibold text-white">{firstName}</span>
          </p>
          {user.role === "demo" && (
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
              Compte démo
            </span>
          )}
        </div>

        <p className="mt-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Solde disponible
        </p>
        <p className="mt-1 font-num text-[28px] font-extrabold leading-none tracking-tight text-white">
          {formatCurrency(summary.availableBalanceCents)}
        </p>
        <p className="mt-2 text-[11px] text-slate-400">
          Patrimoine total :{" "}
          <span className="font-num font-semibold text-slate-200">
            {formatCurrency(summary.totalPortfolioCents)}
          </span>
        </p>

        {/* 3 Large Thumb-Friendly Action Buttons */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setDepositOpen(true)}
            className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-white/10 py-3 text-xs font-semibold text-white transition-transform active:scale-95 active:bg-white/15"
          >
            <ArrowDownLeft className="h-5 w-5 text-white" />
            <span>Déposer</span>
          </button>
          <button
            type="button"
            onClick={() => setWithdrawOpen(true)}
            className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 py-3 text-xs font-bold text-white shadow-sm shadow-emerald-600/30 transition-transform active:scale-95 active:bg-emerald-600"
          >
            <ArrowUpRight className="h-5 w-5 text-white" />
            <span>Retirer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setInvestPreselect({});
              setInvestOpen(true);
            }}
            className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-sm shadow-emerald-600/30 transition-colors hover:bg-emerald-700 active:scale-95"
          >
            <Plus className="h-5 w-5 text-white" />
            <span>Investir</span>
          </button>
        </div>
      </section>

      {/* Desktop Greeting & Primary Actions */}
      <div className="hidden md:flex md:items-center md:justify-between md:gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[28px] font-bold tracking-tight text-slate-900">
              Bonjour, {firstName}
            </h1>
            {user.role === "demo" && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                Compte démo
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Patrimoine total estimé :{" "}
            <span className="font-num font-semibold text-slate-900">
              {formatCurrency(summary.totalPortfolioCents)}
            </span>{" "}
            • Plafond retrait restant aujourd&apos;hui :{" "}
            <span className="font-num font-medium text-slate-700">
              {formatCurrency(summary.remainingDailyLimitCents)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDepositOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <ArrowDownLeft className="h-4 w-4 text-slate-600" />
            Déposer
          </button>
          <button
            type="button"
            onClick={() => setWithdrawOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
          >
            <ArrowUpRight className="h-4 w-4 text-emerald-700" />
            Retirer
          </button>
          <button
            type="button"
            onClick={() => {
              setInvestPreselect({});
              setInvestOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/30 transition-colors hover:bg-emerald-700 active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Investir
          </button>
        </div>
      </div>

      <section
        aria-labelledby="next-action-title"
        className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
            {nextAction.kind === "claim" ? (
              <Wallet className="h-5 w-5" />
            ) : nextAction.kind === "link" &&
              nextAction.href.startsWith("/apprentissage/") ? (
              <BookOpen className="h-5 w-5" />
            ) : (
              <FileText className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-800">
              Votre prochaine action
            </p>
            <h2
              id="next-action-title"
              className="mt-0.5 text-sm font-bold text-slate-900 sm:text-base"
            >
              {nextAction.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {nextAction.description}
            </p>
          </div>
        </div>
        {nextAction.kind === "claim" ? (
          <button
            type="button"
            onClick={() => setClaimTarget({ open: true, investment: null })}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
          >
            {nextAction.label}
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <Link
            href={nextAction.href}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
          >
            {nextAction.label}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </section>

      {/* Mon activité du jour */}
      <DailyActivityCard activity={data.dailyActivity} />

      <EarningsChart
        series14d={data.chartSeries14d}
        series30d={data.chartSeries30d}
        investments={data.investments}
        serverNow={data.serverNow}
      />

      {/* Mobile Compact 2x2 KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 md:hidden">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Capital actif ({summary.activeInvestmentsCount})
          </p>
          <p className="mt-1.5 font-num text-sm font-extrabold text-slate-900">
            {formatCurrency(summary.activeInvestedCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Revenu / jour
          </p>
          <p className="mt-1.5 font-num text-sm font-extrabold text-emerald-700">
            +{formatCurrency(summary.dailyRunRateCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
            Prêt à retirer
          </p>
          <p className="mt-1.5 font-num text-sm font-extrabold text-emerald-700">
            +{formatCurrency(summary.claimableNowCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Total perçu
          </p>
          <p className="mt-1.5 font-num text-sm font-extrabold text-slate-900">
            +{formatCurrency(summary.totalYieldEarnedCents, true)}
          </p>
        </div>
      </div>

      {/* Desktop Row 1: 4 Single-Row KPI Summary Cards */}
      <div className="hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Solde disponible
            </span>
            <Wallet className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-3 font-num text-xl font-bold tracking-tight text-slate-900 xl:text-[22px]">
            {formatCurrency(summary.availableBalanceCents)}
          </p>
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-500">Retirable à tout moment</span>
            <button
              type="button"
              onClick={() => setWithdrawOpen(true)}
              className="font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Retirer →
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Capital actif
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-num text-[11px] font-semibold text-slate-600">
              {summary.activeInvestmentsCount} plan
              {summary.activeInvestmentsCount > 1 ? "s" : ""}
            </span>
          </div>
          <p className="mt-3 font-num text-xl font-bold tracking-tight text-slate-900 xl:text-[22px]">
            {formatCurrency(summary.activeInvestedCents)}
          </p>
          <p className="mt-2.5 text-xs text-slate-500">
            Capital restitué à l&apos;échéance ou sur demande
          </p>
        </div>

        <div
          className={cn(
            "rounded-2xl border p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
            summary.claimableNowCents > 0
              ? "border-emerald-200 bg-white"
              : "border-slate-200 bg-white"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Prêt à retirer
            </span>
            {summary.claimableNowCents > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Disponible
              </span>
            ) : (
              <Clock className="h-4 w-4 text-slate-400" />
            )}
          </div>
          <p
            className={cn(
              "mt-3 font-num text-xl font-bold tracking-tight xl:text-[22px]",
              summary.claimableNowCents > 0 ? "text-emerald-600" : "text-slate-900"
            )}
          >
            +{formatCurrency(summary.claimableNowCents)}
          </p>
          <div className="mt-2.5 text-xs text-slate-500">
            {summary.claimableNowCents > 0 ? (
              <button
                type="button"
                onClick={() => setClaimTarget({ open: true, investment: null })}
                className="font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Encaisser {summary.claimableCount} versement
                {summary.claimableCount > 1 ? "s" : ""} →
              </button>
            ) : summary.nextClaimAt ? (
              <span>
                Prochain dans{" "}
                <span className="font-num font-semibold text-slate-700">
                  {formatCountdown(summary.nextClaimAt, nowMs)}
                </span>
              </span>
            ) : (
              <span>Aucun cycle actif</span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Revenu quotidien
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 font-num text-xl font-bold tracking-tight text-slate-900 xl:text-[22px]">
            +{formatCurrency(summary.dailyRunRateCents)}
            <span className="ml-1 font-sans text-xs font-medium text-slate-400">
              /j
            </span>
          </p>
          <p className="mt-2.5 text-xs text-slate-500">
            Gains totaux perçus :{" "}
            <span className="font-num font-semibold text-emerald-700">
              +{formatCurrency(summary.totalYieldEarnedCents)}
            </span>
          </p>
        </div>
      </div>

      {/* Row 2: Active Investments & Daily Claim Engine */}
      <section
        id="active-investments"
        className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Vos investissements &amp; retraits quotidiens
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Retirez vos rendements à chaque fin de cycle de 24h ou libérez
              votre capital sur demande.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={handleSimulateDay}
                disabled={simulating}
                title="Avance de 24h les cycles de vos plans actifs afin de tester immédiatement un retrait quotidien."
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-60"
              >
                {simulating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FastForward className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>Simuler +24h</span>
              </button>
            )}

            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
              {[
                { id: "active" as const, label: `Actifs (${activeCount})` },
                { id: "closed" as const, label: `Clôturés (${closedCount})` },
                { id: "all" as const, label: `Tous (${investments.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors whitespace-nowrap",
                    filter === tab.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredInvestments.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <TrendingUp className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {filter === "closed"
                ? "Aucun investissement clôturé"
                : "Aucun investissement actif"}
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
              {summary.availableBalanceCents < 100_000
                ? "Déposez d'abord des fonds sur votre portefeuille FCFA (dès 3 000 FCFA pour le pack D1 TikTok) puis activez votre premier pack."
                : "Votre solde est prêt. Choisissez un pack pour générer votre premier retrait quotidien dans 24h."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {summary.availableBalanceCents < 300_000 && (
                <button
                  type="button"
                  onClick={() => setDepositOpen(true)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Déposer des fonds
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setInvestPreselect({});
                  setInvestOpen(true);
                }}
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Ouvrir un plan
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 pl-6 pr-4">Plateforme</th>
                    <th className="px-4 py-3.5 text-right">Capital</th>
                    <th className="px-4 py-3.5 text-right">Gain / jour</th>
                    <th className="px-4 py-3.5">Progression</th>
                    <th className="px-4 py-3.5 text-right">Déjà perçu</th>
                    <th className="px-4 py-3.5">Statut 24h</th>
                    <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvestments.map((inv) => (
                    <tr
                      key={inv.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="py-4 pl-6 pr-4">
                        <div className="flex items-center gap-3">
                          <PlatformBadge slug={inv.planSlug} size="sm" />
                          <div>
                            <p className="flex items-center gap-1.5 font-semibold text-slate-900 leading-tight">
                              <span className="font-num rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                {getPlatformMeta(inv.planSlug, inv.planName).code}
                              </span>
                              <span>{inv.planName}</span>
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              <span className="font-num font-semibold text-emerald-700">
                                {formatRateBps(inv.dailyRateBps)}/j
                              </span>{" "}
                              • {inv.durationDays} jours
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right font-num font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(inv.amountCents)}
                      </td>
                      <td className="px-4 py-4 text-right font-num font-semibold text-emerald-600 whitespace-nowrap">
                        +{formatCurrency(inv.dailyPayoutCents)}
                      </td>
                      <td className="px-4 py-4 min-w-[155px]">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-num font-medium text-slate-700">
                            Jour {inv.daysClaimed}/{inv.durationDays}
                          </span>
                          <span className="font-num text-slate-400">
                            {inv.progressPercent} %
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-300",
                              inv.status === "active"
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            )}
                            style={{ width: `${inv.progressPercent}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right font-num text-sm text-slate-700 whitespace-nowrap">
                        +{formatCurrency(inv.totalWithdrawnCents)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1.5">
                          {inv.status === "active" ? (
                            inv.canClaim ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Prêt (+{formatCurrency(inv.claimableAmountCents)})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1 font-num text-xs font-medium text-amber-800">
                                <Clock className="h-3.5 w-3.5 text-amber-600" />
                                {formatCountdown(inv.nextClaimAt, nowMs)}
                              </span>
                            )
                          ) : inv.status === "completed" ? (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                              Échu • Capital rendu
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                              Retiré par anticipation
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500">
                            {inv.status === "active"
                              ? `Renouvellement : ${formatDateTimeFR(inv.nextClaimAt)}`
                              : "Renouvellement terminé"}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                        {inv.status === "active" ? (
                          <div className="inline-flex items-center justify-end gap-2">
                            {inv.canClaim ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setClaimTarget({ open: true, investment: inv })
                                }
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                              >
                                Retirer {formatCurrency(inv.claimableAmountCents)}
                              </button>
                            ) : (
                              <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-400">
                                En cours
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setEarlyExitTarget(inv)}
                              title={`Retirer le capital (${formatRateBps(inv.earlyExitFeeBps)} frais)`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Capital
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Clôturé</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="divide-y divide-slate-100 lg:hidden">
              {filteredInvestments.map((inv) => (
                <div key={inv.id} className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <PlatformBadge slug={inv.planSlug} size="sm" />
                      <div>
                        <p className="flex items-center gap-1.5 font-semibold text-slate-900 leading-tight">
                          <span className="font-num rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            {getPlatformMeta(inv.planSlug, inv.planName).code}
                          </span>
                          <span>{inv.planName}</span>
                        </p>
                        <p className="text-xs text-slate-500">
                          <span className="font-num font-semibold text-emerald-700">
                            {formatRateBps(inv.dailyRateBps)}/j
                          </span>{" "}
                          • Jour {inv.daysClaimed}/{inv.durationDays}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {inv.status === "active"
                            ? `Renouvellement : ${formatDateTimeFR(inv.nextClaimAt)}`
                            : "Renouvellement terminé"}
                        </p>
                      </div>
                    </div>
                    {inv.status === "active" ? (
                      inv.canClaim ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          Prêt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-num text-xs font-medium text-amber-800">
                          <Clock className="h-3 w-3" />
                          {formatCountdown(inv.nextClaimAt, nowMs)}
                        </span>
                      )
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {inv.status === "completed" ? "Terminé" : "Clôturé"}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <p className="text-slate-500">Capital</p>
                      <p className="mt-0.5 font-num font-semibold text-slate-900">
                        {formatCurrency(inv.amountCents, true)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Gain / jour</p>
                      <p className="mt-0.5 font-num font-semibold text-emerald-600">
                        +{formatCurrency(inv.dailyPayoutCents)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Perçu</p>
                      <p className="mt-0.5 font-num font-semibold text-slate-900">
                        +{formatCurrency(inv.totalWithdrawnCents, true)}
                      </p>
                    </div>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${inv.progressPercent}%` }}
                    />
                  </div>

                  {inv.status === "active" && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!inv.canClaim}
                        onClick={() =>
                          setClaimTarget({ open: true, investment: inv })
                        }
                        className="h-11 flex-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {inv.canClaim
                          ? `Retirer +${formatCurrency(inv.claimableAmountCents)}`
                          : "En cours (cycle 24h)"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEarlyExitTarget(inv)}
                        className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 active:bg-slate-50"
                      >
                        Capital
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Recent Transactions */}
      <div className="grid grid-cols-1 gap-6">
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Activité récente
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Derniers mouvements sur votre compte
              </p>
            </div>
            <Link
              href="/history"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Tout voir →
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
              <p className="text-sm font-medium text-slate-700">
                Aucune transaction enregistrée
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Vos dépôts, gains quotidiens et retraits seront tracés ici en
                temps réel.
              </p>
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {recentTransactions.slice(0, 6).map((tx) => {
                const meta = TRANSACTION_TYPE_META[tx.type] ?? {
                  shortLabel: tx.type,
                  badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
                };
                return (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                            meta.badgeClass
                          )}
                        >
                          {meta.shortLabel}
                        </span>
                        <span className="truncate text-sm font-medium text-slate-900">
                          {tx.methodLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {formatDateTimeFR(tx.createdAt)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 font-num text-sm font-semibold",
                        tx.direction === "credit"
                          ? "text-emerald-600"
                          : "text-slate-900"
                      )}
                    >
                      {formatSignedCurrency(tx.amountCents, tx.direction)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Transactional Modals */}
      <DepositModal
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        onSuccess={refreshData}
      />

      <InvestModal
        open={investOpen}
        onClose={() => setInvestOpen(false)}
        plans={plans}
        initialPlanId={investPreselect.planId}
        initialQuantity={investPreselect.quantity}
        availableBalanceCents={summary.availableBalanceCents}
        onOpenDeposit={() => setDepositOpen(true)}
        onSuccess={refreshData}
      />

      <WithdrawModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        availableBalanceCents={summary.availableBalanceCents}
        remainingDailyLimitCents={summary.remainingDailyLimitCents}
        defaultPayoutType={user.defaultPayoutType}
        defaultPayoutValue={user.defaultPayoutValue}
        defaultRecipientName={user.fullName}
        onSuccess={refreshData}
      />

      <ClaimYieldModal
        open={claimTarget.open}
        onClose={() => setClaimTarget({ open: false, investment: null })}
        investment={claimTarget.investment}
        totalAllCents={summary.claimableNowCents}
        totalAllCount={summary.claimableCount}
        defaultDestination={defaultDest}
        onSuccess={refreshData}
      />

      <EarlyExitModal
        open={Boolean(earlyExitTarget)}
        onClose={() => setEarlyExitTarget(null)}
        investment={earlyExitTarget}
        onSuccess={refreshData}
      />
    </div>
  );
}
