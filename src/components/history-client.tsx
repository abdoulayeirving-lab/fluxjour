"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Loader2, Search, X } from "lucide-react";
import type { SerializedTransaction } from "@/lib/portfolio";
import {
  cn,
  formatCurrency,
  formatDateTimeFR,
  formatSignedCurrency,
  TRANSACTION_TYPE_META,
} from "@/lib/format";

const FILTER_TABS = [
  { id: "all", label: "Tout" },
  { id: "daily_yield", label: "Gains quotidiens" },
  { id: "withdrawal", label: "Retraits" },
  { id: "investment", label: "Investissements" },
  { id: "deposit", label: "Dépôts" },
  { id: "capital_return", label: "Capital rendu" },
];

interface HistoryTotals {
  yieldCents: number;
  withdrawalCents: number;
  depositCents: number;
  investedCents: number;
}

export function HistoryClient({
  initialTransactions,
  initialTotals,
}: {
  initialTransactions: SerializedTransaction[];
  initialTotals: HistoryTotals;
}) {
  const searchParams = useSearchParams();
  const initialType = searchParams.get("type") ?? "all";

  const [type, setType] = useState(initialType);
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [items, setItems] = useState<SerializedTransaction[]>(initialTransactions);
  const [totals, setTotals] = useState<HistoryTotals>(initialTotals);
  const [loading, setLoading] = useState(false);

  const buildParams = useCallback(
    (extra?: Record<string, string>) => {
      const params = new URLSearchParams();
      if (type && type !== "all") params.set("type", type);
      if (query.trim()) params.set("q", query.trim());
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (extra) {
        for (const [k, v] of Object.entries(extra)) params.set(k, v);
      }
      return params.toString();
    },
    [type, query, from, to]
  );

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = buildParams();
        const res = await fetch(`/api/transactions${qs ? `?${qs}` : ""}`, {
          cache: "no-store",
        });
        if (res.ok && active) {
          const data = await res.json();
          setItems(data.transactions ?? []);
          if (data.totals) setTotals(data.totals);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [buildParams]);

  const csvUrl = `/api/transactions?${buildParams({ format: "csv" })}`;
  const hasFilters = type !== "all" || query.trim() !== "" || from !== "" || to !== "";

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3.5 py-5 sm:px-6 md:space-y-6 md:py-8 lg:px-8">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
            Historique
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:mt-1 sm:text-sm">
            Tous vos dépôts, packs, gains quotidiens et retraits.
          </p>
        </div>

        <a
          href={csvUrl}
          download="fluxjour-historique.csv"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 sm:h-auto sm:px-4 sm:py-2.5 sm:text-sm"
        >
          <Download className="h-4 w-4 text-slate-600" />
          <span>CSV</span>
        </a>
      </div>

      {/* Compact summary totals */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            Gains quotidiens
          </p>
          <p className="mt-1 font-num text-sm font-bold text-emerald-600 sm:text-lg">
            +{formatCurrency(totals.yieldCents, true)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            Retraits
          </p>
          <p className="mt-1 font-num text-sm font-bold text-slate-900 sm:text-lg">
            -{formatCurrency(totals.withdrawalCents, true)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            Investi
          </p>
          <p className="mt-1 font-num text-sm font-bold text-slate-900 sm:text-lg">
            {formatCurrency(totals.investedCents, true)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            Déposé
          </p>
          <p className="mt-1 font-num text-sm font-bold text-slate-900 sm:text-lg">
            {formatCurrency(totals.depositCents, true)}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="space-y-3 border-b border-slate-100 p-3.5 sm:space-y-4 sm:p-5">
          <div className="-mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setType(tab.id)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:rounded-lg sm:py-1.5",
                  type === tab.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 md:grid-cols-12 md:gap-3">
            <div className="relative col-span-2 md:col-span-6">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="TikTok, Instagram, référence..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-emerald-600 focus:bg-white sm:text-sm"
              />
            </div>
            <div className="col-span-1 md:col-span-3">
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                aria-label="Date de début"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2.5 text-xs text-slate-700 outline-none focus:border-emerald-600 focus:bg-white sm:px-3 sm:text-sm"
              />
            </div>
            <div className="col-span-1 flex gap-1.5 md:col-span-3">
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                aria-label="Date de fin"
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2.5 text-xs text-slate-700 outline-none focus:border-emerald-600 focus:bg-white sm:px-3 sm:text-sm"
              />
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setType("all");
                    setQuery("");
                    setFrom("");
                    setTo("");
                  }}
                  title="Réinitialiser les filtres"
                  className="shrink-0 rounded-xl border border-slate-200 px-2.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Cards + Desktop Table */}
        <div className="relative">
          {loading && (
            <div className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-500 shadow-xs">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
              Mise à jour...
            </div>
          )}

          {items.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Aucune transaction trouvée
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Essayez un autre filtre ou réinitialisez votre recherche.
              </p>
            </div>
          ) : (
            <>
              {/* Native Mobile Stacked Transaction List */}
              <ul className="divide-y divide-slate-100 md:hidden">
                {items.map((tx) => {
                  const meta = TRANSACTION_TYPE_META[tx.type] ?? {
                    label: tx.type,
                    shortLabel: tx.type,
                    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
                  };
                  return (
                    <li
                      key={tx.id}
                      className="flex items-start justify-between gap-3 px-4 py-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                              meta.badgeClass
                            )}
                          >
                            {meta.shortLabel}
                          </span>
                          <span className="truncate font-num text-[10px] text-slate-400">
                            {tx.reference}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                          {tx.description}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {formatDateTimeFR(tx.createdAt)} • {tx.methodLabel}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 pt-0.5 font-num text-sm font-bold whitespace-nowrap",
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

              {/* Desktop Full Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 pl-6 pr-4">Date</th>
                  <th className="px-4 py-3.5">Référence</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Description</th>
                  <th className="px-4 py-3.5">Statut</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((tx) => {
                  const meta = TRANSACTION_TYPE_META[tx.type] ?? {
                    label: tx.type,
                    shortLabel: tx.type,
                    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
                  };
                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="py-3.5 pl-6 pr-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTimeFR(tx.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 font-num text-xs font-medium text-slate-500 whitespace-nowrap">
                        {tx.reference}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold",
                            meta.badgeClass
                          )}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-sm">
                        <p className="truncate font-medium text-slate-900">
                          {tx.description}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {tx.methodLabel}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Exécuté
                        </span>
                      </td>
                      <td
                        className={cn(
                          "py-3.5 pl-4 pr-6 text-right font-num font-semibold whitespace-nowrap",
                          tx.direction === "credit"
                            ? "text-emerald-600"
                            : "text-slate-900"
                        )}
                      >
                        {formatSignedCurrency(tx.amountCents, tx.direction)}
                      </td>
                    </tr>
                  );
                })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
