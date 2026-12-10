"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  Filter,
  Loader2,
  Receipt,
  Search,
  Send,
  Wallet,
  X,
  XCircle,
  Clock,
} from "lucide-react";
import { cn, formatCurrency, formatDateFR, formatDateTimeFR } from "@/lib/format";
import type {
  WithdrawalDetail,
  WithdrawalMethodType,
  WithdrawalSummary,
} from "@/lib/withdrawals";

type PeriodFilter = "all" | "today" | "week" | "month";
type MethodFilter = "all" | WithdrawalMethodType;
type StatusFilter = "all" | "completed" | "pending" | "failed";

const PERIOD_TABS: Array<{ id: PeriodFilter; label: string }> = [
  { id: "all", label: "Tout" },
  { id: "today", label: "Aujourd'hui" },
  { id: "week", label: "7 jours" },
  { id: "month", label: "30 jours" },
];

const METHOD_OPTIONS: Array<{ id: MethodFilter; label: string }> = [
  { id: "all", label: "Tous les moyens" },
  { id: "wave", label: "Wave Money" },
  { id: "mobile_money", label: "Mobile Money" },
  { id: "sepa", label: "Virement bancaire" },
  { id: "card", label: "Carte bancaire" },
  { id: "unknown", label: "Autre" },
];

const STATUS_OPTIONS: Array<{ id: StatusFilter; label: string }> = [
  { id: "all", label: "Tous les statuts" },
  { id: "completed", label: "Confirmé" },
  { id: "pending", label: "En attente" },
  { id: "failed", label: "Échoué" },
];

function statusLabel(status: string): string {
  if (status === "completed") return "Confirmé";
  if (status === "pending") return "En attente";
  if (status === "failed") return "Échoué";
  return status;
}

function StatusPill({ status }: { status: string }) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Confirmé
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
        <Clock className="h-3.5 w-3.5" />
        En attente
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
        <XCircle className="h-3.5 w-3.5" />
        Échoué
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600">
      {status}
    </span>
  );
}

function MethodIcon({ type }: { type: WithdrawalMethodType }) {
  const cls = "h-4 w-4 shrink-0";
  switch (type) {
    case "wave":
      return <Send className={cn(cls, "text-sky-600")} />;
    case "mobile_money":
      return <Wallet className={cn(cls, "text-emerald-600")} />;
    case "sepa":
      return <Building2 className={cn(cls, "text-slate-600")} />;
    case "card":
      return <CreditCard className={cn(cls, "text-blue-600")} />;
    default:
      return <Receipt className={cn(cls, "text-slate-500")} />;
  }
}

function downloadReceipt(w: WithdrawalDetail) {
  const lines = [
    "REÇU DE RETRAIT — FluxJour (mode démonstration)",
    "=".repeat(48),
    `Référence        : ${w.reference}`,
    `Date             : ${formatDateTimeFR(w.createdAt)}`,
    `Montant          : ${formatCurrency(w.amountCents)}`,
    `Frais            : ${formatCurrency(w.feesCents)}`,
    `Net              : ${formatCurrency(w.netAmountCents)}`,
    `Statut           : ${statusLabel(w.status)}`,
    `Moyen            : ${w.methodDisplayName}`,
    `Destination      : ${w.destination ?? "—"}`,
    `Titulaire        : ${w.recipientName ?? "—"}`,
    `Source           : ${w.sourceLabel}`,
    `Détail moyen     : ${w.methodLabel}`,
    `Description      : ${w.description}`,
    `Investissement   : ${w.investmentPlanName ?? "—"}`,
    `Référence invest.: ${w.investmentId ?? "—"}`,
    "",
    "Chronologie :",
    ...w.timeline.map(
      (t) =>
        `  ${t.done ? "[x]" : "[ ]"} ${t.label}${
          t.at ? ` — ${formatDateTimeFR(t.at)}` : ""
        }`
    ),
    "",
    `Émis le : ${formatDateTimeFR(new Date().toISOString())}`,
  ].join("\n");

  const blob = new Blob(["\uFEFF" + lines], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `recu-retrait-${w.reference}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function WithdrawalDetailPanel({ w }: { w: WithdrawalDetail }) {
  return (
    <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-6">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Informations */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Détails du retrait
          </h3>
          <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
            {[
              { label: "Référence", value: w.reference },
              { label: "Date & heure", value: formatDateTimeFR(w.createdAt) },
              { label: "Date", value: formatDateFR(w.createdAt) },
              { label: "Montant", value: formatCurrency(w.amountCents) },
              { label: "Frais", value: formatCurrency(w.feesCents) },
              { label: "Net versé", value: formatCurrency(w.netAmountCents) },
              { label: "Statut", value: statusLabel(w.status) },
              { label: "Moyen", value: w.methodDisplayName },
              { label: "Destination (masquée)", value: w.destination ?? "—" },
              { label: "Titulaire", value: w.recipientName ?? "—" },
              { label: "Source", value: w.sourceLabel },
              { label: "Libellé moyen", value: w.methodLabel },
              { label: "Description", value: w.description },
              { label: "Pack lié", value: w.investmentPlanName ?? "—" },
              {
                label: "Montant du pack",
                value:
                  w.investmentAmountCents != null
                    ? formatCurrency(w.investmentAmountCents)
                    : "—",
              },
              { label: "Identifiant investissement", value: w.investmentId ?? "—" },
            ].map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {item.label}
                </dt>
                <dd className="mt-0.5 break-words font-medium text-slate-800">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Timeline + reçu */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Suivi de la transaction
          </h3>
          <ol className="space-y-2.5">
            {w.timeline.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5">
                {step.done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                )}
                <div>
                  <p
                    className={cn(
                      "text-xs font-semibold",
                      step.done ? "text-slate-900" : "text-slate-500"
                    )}
                  >
                    {step.label}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {step.at ? formatDateTimeFR(step.at) : "—"}
                    {step.note ? ` • ${step.note}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => downloadReceipt(w)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Télécharger le reçu
            </button>
            <Link
              href={`/history?type=withdrawal&q=${encodeURIComponent(w.reference)}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              Voir dans l&apos;historique
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WithdrawalsClient() {
  const [withdrawals, setWithdrawals] = useState<WithdrawalDetail[]>([]);
  const [summary, setSummary] = useState<WithdrawalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [period, setPeriod] = useState<PeriodFilter>("all");
  const [method, setMethod] = useState<MethodFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/withdrawals", { cache: "no-store" });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "Erreur");
      setWithdrawals(payload.withdrawals ?? []);
      setSummary(payload.summary ?? null);
      setNowMs(Date.now());
    } catch {
      setError("Impossible de charger vos retraits.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const filtered = useMemo(() => {
    const now = nowMs;
    const periodMs =
      period === "today"
        ? -1 // filtré par jour calendaire
        : period === "week"
          ? 7 * 24 * 60 * 60 * 1000
          : period === "month"
            ? 30 * 24 * 60 * 60 * 1000
            : null;

    let startOfDayMs: number | null = null;
    if (period === "today") {
      const d = new Date();
      d.setUTCHours(0, 0, 0, 0);
      startOfDayMs = d.getTime();
    }

    const q = query.trim().toLowerCase();

    return withdrawals.filter((w) => {
      const createdMs = new Date(w.createdAt).getTime();

      if (startOfDayMs !== null && createdMs < startOfDayMs) return false;
      if (periodMs !== null && periodMs > 0 && createdMs < now - periodMs)
        return false;
      if (method !== "all" && w.methodType !== method) return false;
      if (status !== "all" && w.status !== status) return false;
      if (q) {
        const haystack = [
          w.reference,
          w.methodLabel,
          w.description,
          w.destination ?? "",
          w.recipientName ?? "",
          w.investmentPlanName ?? "",
          w.sourceLabel,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [withdrawals, period, method, status, query, nowMs]);

  const filteredTotalCents = filtered
    .filter((w) => w.status === "completed")
    .reduce((sum, w) => sum + w.amountCents, 0);

  const hasFilters =
    period !== "all" || method !== "all" || status !== "all" || query.trim() !== "";

  const csvUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set("type", "withdrawal");
    if (query.trim()) params.set("q", query.trim());
    params.set("format", "csv");
    return `/api/transactions?${params.toString()}`;
  }, [query]);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3.5 py-5 sm:px-6 md:space-y-6 md:py-8 lg:px-8">
      {/* En-tête */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
            <Receipt className="h-5 w-5 text-emerald-600 sm:h-6 sm:w-6" />
            Suivi détaillé des retraits
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:mt-1 sm:text-sm">
            Chaque retrait avec montant, moyen, destination masquée, statut,
            référence, source, frais, chronologie et reçu.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={csvUrl}
            download="fluxjour-retraits.csv"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 sm:px-4 sm:text-sm"
          >
            <Download className="h-4 w-4 text-slate-600" />
            CSV
          </a>
          <Link
            href="/wallet"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 sm:px-4 sm:text-sm"
          >
            <ArrowUpRight className="h-4 w-4" />
            Nouveau retrait
          </Link>
        </div>
      </div>

      {/* Résumé */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
        <SummaryCard
          label="Aujourd'hui"
          value={formatCurrency(summary?.withdrawnTodayCents ?? 0, true)}
          sub={`${summary?.withdrawalCountToday ?? 0} retrait${
            (summary?.withdrawalCountToday ?? 0) > 1 ? "s" : ""
          }`}
        />
        <SummaryCard
          label="7 derniers jours"
          value={formatCurrency(summary?.withdrawnThisWeekCents ?? 0, true)}
        />
        <SummaryCard
          label="30 derniers jours"
          value={formatCurrency(summary?.withdrawnThisMonthCents ?? 0, true)}
        />
        <SummaryCard
          label="Total retiré"
          value={formatCurrency(summary?.totalWithdrawnCents ?? 0, true)}
          sub={`${summary?.withdrawalCount ?? 0} retrait${
            (summary?.withdrawalCount ?? 0) > 1 ? "s" : ""
          }`}
        />
        <SummaryCard
          label="Montant moyen"
          value={formatCurrency(summary?.averageWithdrawalCents ?? 0, true)}
          sub={`Max : ${formatCurrency(summary?.largestWithdrawalCents ?? 0, true)}`}
        />
        <SummaryCard
          label="Plafond restant"
          value={formatCurrency(summary?.remainingDailyLimitCents ?? 0, true)}
          sub={`sur ${formatCurrency(summary?.dailyWithdrawalLimitCents ?? 0, true)} / jour`}
        />
      </div>

      {/* Répartition par moyen */}
      {summary && summary.totalWithdrawnCents > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Répartition par moyen de retrait
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {METHOD_OPTIONS.filter((m) => m.id !== "all").map((m) => {
              const amount = summary.byMethod[m.id as WithdrawalMethodType] ?? 0;
              const share =
                summary.totalWithdrawnCents > 0
                  ? Math.round((amount / summary.totalWithdrawnCents) * 100)
                  : 0;
              return (
                <div key={m.id} className="rounded-xl bg-slate-50 px-3.5 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <MethodIcon type={m.id as WithdrawalMethodType} />
                    {m.label}
                  </div>
                  <p className="mt-1.5 font-num text-sm font-bold text-slate-900">
                    {formatCurrency(amount, true)}
                  </p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400">{share} %</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filtres */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="space-y-3 border-b border-slate-100 p-3.5 sm:space-y-4 sm:p-5">
          <div className="-mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:rounded-lg sm:py-1.5",
                  period === tab.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 md:grid-cols-12 md:gap-3">
            <div className="relative col-span-2 md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Référence, destination, pack, moyen..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-emerald-600 focus:bg-white sm:text-sm"
              />
            </div>
            <div className="col-span-1 md:col-span-3">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as MethodFilter)}
                aria-label="Moyen de retrait"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2.5 text-xs text-slate-700 outline-none focus:border-emerald-600 focus:bg-white sm:px-3 sm:text-sm"
              >
                {METHOD_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-1 flex gap-1.5 md:col-span-4">
              <div className="relative min-w-0 flex-1">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StatusFilter)}
                  aria-label="Statut"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-emerald-600 focus:bg-white sm:text-sm"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setPeriod("all");
                    setMethod("all");
                    setStatus("all");
                    setQuery("");
                  }}
                  title="Réinitialiser les filtres"
                  className="shrink-0 rounded-xl border border-slate-200 px-2.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {filtered.length > 0 && (
            <p className="text-[11px] text-slate-400">
              {filtered.length} retrait{filtered.length > 1 ? "s" : ""} affiché
              {filtered.length > 1 ? "s" : ""} • total filtré :{" "}
              <span className="font-num font-semibold text-slate-600">
                {formatCurrency(filteredTotalCents, true)}
              </span>
            </p>
          )}
        </div>

        {/* Liste */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 px-6 py-14 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Chargement...
          </div>
        ) : error ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-50"
            >
              Réessayer
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Receipt className="mx-auto h-5 w-5 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {withdrawals.length === 0
                ? "Aucun retrait enregistré"
                : "Aucun retrait ne correspond à vos filtres"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {withdrawals.length === 0
                ? "Vos retraits externes et retraits de gains apparaîtront ici avec tout leur détail."
                : "Essayez un autre filtre ou réinitialisez votre recherche."}
            </p>
            {withdrawals.length === 0 && (
              <Link
                href="/wallet"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Effectuer un retrait
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Mobile */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((w) => {
                const expanded = expandedId === w.id;
                return (
                  <li key={w.id} className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : w.id)}
                      className="flex w-full items-start justify-between gap-3 text-left"
                      aria-expanded={expanded}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <MethodIcon type={w.methodType} />
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {w.methodDisplayName}
                          </span>
                          <span className="truncate font-num text-[10px] text-slate-400">
                            {w.reference}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {formatDateTimeFR(w.createdAt)} • {w.sourceLabel}
                        </p>
                        <div className="mt-1.5">
                          <StatusPill status={w.status} />
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                        <span className="font-num text-sm font-bold text-slate-900">
                          -{formatCurrency(w.amountCents)}
                        </span>
                        {expanded ? (
                          <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                    </button>
                    {expanded && (
                      <div className="mt-3 -mx-4">
                        <WithdrawalDetailPanel w={w} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Desktop */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 pl-6 pr-4">Date</th>
                    <th className="px-4 py-3.5">Référence</th>
                    <th className="px-4 py-3.5">Moyen</th>
                    <th className="px-4 py-3.5">Destination</th>
                    <th className="px-4 py-3.5">Source</th>
                    <th className="px-4 py-3.5">Statut</th>
                    <th className="px-4 py-3.5 text-right">Frais</th>
                    <th className="py-3.5 pl-4 pr-4 text-right">Montant</th>
                    <th className="py-3.5 pr-6 text-right">Détail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((w) => {
                    const expanded = expandedId === w.id;
                    return (
                      <Fragment key={w.id}>
                        <tr
                          className={cn(
                            "transition-colors hover:bg-slate-50/70",
                            expanded && "bg-slate-50/70"
                          )}
                        >
                          <td className="py-3.5 pl-6 pr-4 text-xs text-slate-600 whitespace-nowrap">
                            {formatDateTimeFR(w.createdAt)}
                          </td>
                          <td className="px-4 py-3.5 font-num text-xs font-medium text-slate-500 whitespace-nowrap">
                            {w.reference}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="flex items-center gap-2 text-xs font-medium text-slate-800">
                              <MethodIcon type={w.methodType} />
                              {w.methodDisplayName}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 max-w-[12rem]">
                            <p className="truncate text-xs text-slate-600">
                              {w.destination ?? "—"}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 max-w-[10rem]">
                            <p className="truncate text-xs text-slate-600">
                              {w.sourceLabel}
                            </p>
                            {w.investmentPlanName && (
                              <p className="truncate text-[11px] text-slate-400">
                                {w.investmentPlanName}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <StatusPill status={w.status} />
                          </td>
                          <td className="px-4 py-3.5 text-right font-num text-xs text-slate-500 whitespace-nowrap">
                            {formatCurrency(w.feesCents)}
                          </td>
                          <td className="py-3.5 pl-4 pr-4 text-right font-num font-semibold text-slate-900 whitespace-nowrap">
                            -{formatCurrency(w.amountCents)}
                          </td>
                          <td className="py-3.5 pr-6 text-right">
                            <button
                              type="button"
                              onClick={() => setExpandedId(expanded ? null : w.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                              aria-expanded={expanded}
                            >
                              {expanded ? "Fermer" : "Détail"}
                              {expanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </td>
                        </tr>
                        {expanded && (
                          <tr>
                            <td colSpan={9} className="p-0">
                              <WithdrawalDetailPanel w={w} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
      <p className="text-[11px] font-medium text-slate-500 sm:text-xs">{label}</p>
      <p className="mt-1 font-num text-sm font-bold text-slate-900 sm:text-lg">
        {value}
      </p>
      {sub && <p className="mt-1 text-[10px] text-slate-400 sm:text-[11px]">{sub}</p>}
    </div>
  );
}
