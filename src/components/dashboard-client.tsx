"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  FileText,
  Plus,
  Wallet,
} from "lucide-react";
import type { DashboardData } from "@/lib/portfolio";
import {
  formatCurrency,
  formatDateTimeFR,
} from "@/lib/format";
import { EarningsChart } from "@/components/earnings-chart";
import {
  ClaimYieldModal,
  DepositModal,
  InvestModal,
  WithdrawModal,
} from "@/components/action-modals";
import { useToast } from "@/components/toast-provider";

interface DashboardClientProps {
  initialData: DashboardData;
}

export function DashboardClient({ initialData }: DashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { notify } = useToast();

  const [data, setData] = useState<DashboardData>(initialData);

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
  const [claimOpen, setClaimOpen] = useState(false);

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
        router.refresh();
      }
    } catch {
      notify("Impossible d'actualiser les données.", "error");
    }
  }, [router, notify]);

  const { user, summary, plans } = data;
  const firstName = user.fullName.split(" ")[0];
  const payoutPrefix =
    user.defaultPayoutType === "wave"
      ? "Wave Money"
      : user.defaultPayoutType === "mobile_money"
        ? "Mobile Money"
        : user.defaultPayoutType === "card"
          ? "Carte"
          : "Banque";
  const defaultDest =
    user.defaultPayoutValue && user.defaultPayoutValue !== "Non renseigné"
      ? `${payoutPrefix} • ${user.defaultPayoutValue}`
      : "Mobile Money principal";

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
              href: "/investments",
              title: "Consulter la prochaine échéance",
              description: `Prochain renouvellement : ${formatDateTimeFR(summary.nextClaimAt)}.`,
              label: "Voir mes investissements",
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
        aria-label="Synthèse du portefeuille"
        className="hidden gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 md:grid md:grid-cols-4"
      >
        <div className="bg-white px-4 py-4 sm:px-5">
          <p className="text-[11px] font-medium text-slate-500">Solde disponible</p>
          <p className="mt-1.5 font-num text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            {formatCurrency(summary.availableBalanceCents)}
          </p>
        </div>
        <div className="bg-white px-4 py-4 sm:px-5">
          <p className="text-[11px] font-medium text-slate-500">Patrimoine total</p>
          <p className="mt-1.5 font-num text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            {formatCurrency(summary.totalPortfolioCents)}
          </p>
        </div>
        <div className="bg-white px-4 py-4 sm:px-5">
          <p className="text-[11px] font-medium text-slate-500">Retrait disponible</p>
          <p className="mt-1.5 font-num text-lg font-bold tracking-tight text-emerald-700 sm:text-xl">
            {formatCurrency(summary.claimableNowCents)}
          </p>
        </div>
        <div className="bg-white px-4 py-4 sm:px-5">
          <p className="text-[11px] font-medium text-slate-500">Investissements actifs</p>
          <p className="mt-1.5 font-num text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            {summary.activeInvestmentsCount}
          </p>
        </div>
      </section>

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
            onClick={() => setClaimOpen(true)}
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

      <EarningsChart
        series14d={data.chartSeries14d}
        series30d={data.chartSeries30d}
        investments={data.investments}
        serverNow={data.serverNow}
      />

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
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        investment={null}
        totalAllCents={summary.claimableNowCents}
        totalAllCount={summary.claimableCount}
        defaultDestination={defaultDest}
        onSuccess={refreshData}
      />
    </div>
  );
}
