"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, Minus, Plus } from "lucide-react";
import type { SerializedPlan } from "@/lib/portfolio";
import {
  cn,
  formatCurrency,
  formatFcfaNumber,
  formatRateBps,
} from "@/lib/format";
import { computePlanProjection } from "@/lib/yield";
import { getPlatformMeta, PlatformBadge } from "@/components/platform-badge";

interface YieldSimulatorProps {
  plans: SerializedPlan[];
  isAuthenticated: boolean;
  compact?: boolean;
}

function shortPackPrice(cents: number): string {
  const fcfa = Math.round(cents / 100);
  if (fcfa >= 1_000_000) {
    return `${(fcfa / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M`;
  }
  return `${formatFcfaNumber(fcfa)} F`;
}

export function YieldSimulator({
  plans,
  isAuthenticated,
  compact = false,
}: YieldSimulatorProps) {
  const defaultPlan = plans.find((p) => p.isFeatured) ?? plans[0];
  const [selectedSlug, setSelectedSlug] = useState(defaultPlan?.slug ?? "");
  const [quantity, setQuantity] = useState(1);

  const plan = plans.find((p) => p.slug === selectedSlug) ?? defaultPlan;
  if (!plan) return null;

  const meta = getPlatformMeta(plan.slug, plan.name);
  const unitCents = plan.minAmountCents;
  const unitFcfa = Math.round(unitCents / 100);
  const totalFcfa = unitFcfa * quantity;
  const totalCents = unitCents * quantity;

  const projection = computePlanProjection(
    totalCents,
    plan.dailyRateBps,
    plan.durationDays
  );

  const targetHref = isAuthenticated
    ? `/dashboard?investPlan=${encodeURIComponent(plan.slug)}&qty=${quantity}`
    : `/register?investPlan=${encodeURIComponent(plan.slug)}&qty=${quantity}`;

  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/5",
        compact ? "p-5 sm:p-6" : "p-6 sm:p-7"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <PlatformBadge slug={plan.slug} size="md" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              Simulateur en direct
            </p>
            <h2 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {meta.code} • {plan.name} — {formatCurrency(unitCents)}
            </h2>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-num text-xs font-bold text-emerald-700">
          {formatRateBps(plan.dailyRateBps)}/j
        </span>
      </div>

      {/* 10 Fixed Pack Selector Grid (tactile 2x5 on phones, 5x2 on desktop) */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1.5 sm:grid-cols-5">
        {plans.map((p) => {
          const active = p.slug === plan.slug;
          const pMeta = getPlatformMeta(p.slug, p.name);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedSlug(p.slug)}
              className={cn(
                "flex min-h-[42px] items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-all active:scale-[0.97] min-w-0 sm:min-h-0 sm:gap-1.5",
                active
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/90"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              )}
            >
              <PlatformBadge slug={p.slug} size="xs" />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[11px] font-semibold sm:text-[10.5px]">
                  <span className="font-num text-slate-400">{pMeta.code}</span>{" "}
                  {pMeta.shortName}
                </p>
                <p
                  className={cn(
                    "font-num text-[10px] whitespace-nowrap sm:text-[9.5px]",
                    active ? "font-bold text-emerald-700" : "text-slate-500"
                  )}
                >
                  {shortPackPrice(p.minAmountCents)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quantity Control (1 to 10 packs) */}
      <div className="mt-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Nombre de packs
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Total investi :{" "}
              <strong className="font-num text-slate-900">
                {formatCurrency(totalCents)}
              </strong>
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              aria-label="Diminuer le nombre de packs"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[62px] text-center font-num text-sm font-bold text-slate-900">
              {quantity} pack{quantity > 1 ? "s" : ""}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(10, q + 1))}
              disabled={quantity >= 10}
              aria-label="Augmenter le nombre de packs"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3">
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            aria-label="Ajuster le nombre de packs"
            className="flux-slider"
          />
          <div className="mt-1.5 flex justify-between font-num text-[11px] text-slate-400">
            <span>1× ({shortPackPrice(unitCents)})</span>
            <span>5× ({shortPackPrice(unitCents * 5)})</span>
            <span>10× ({shortPackPrice(unitCents * 10)})</span>
          </div>
        </div>
      </div>

      {/* Main daily output */}
      <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            Retrait par jour
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <CalendarClock className="h-3.5 w-3.5" />
            Toutes les 24h
          </span>
        </div>
        <p className="mt-1 font-num text-2xl font-bold tracking-tight text-emerald-700 sm:text-3xl">
          +{formatCurrency(projection.dailyPayoutCents)}
          <span className="ml-1.5 font-sans text-sm font-medium text-emerald-700/75">
            / jour
          </span>
        </p>
      </div>

      {/* Secondary projections (compact 3-col on mobile too) */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 text-left sm:gap-2.5">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 sm:p-3">
          <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">
            7 jours
          </p>
          <p className="mt-0.5 truncate font-num text-[11px] font-bold text-slate-900 sm:text-sm">
            +{formatCurrency(projection.weeklyPayoutCents, true)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 sm:p-3">
          <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">
            {plan.durationDays} jours
          </p>
          <p className="mt-0.5 truncate font-num text-[11px] font-bold text-emerald-700 sm:text-sm">
            +{formatCurrency(projection.totalYieldCents, true)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 sm:p-3">
          <p className="text-[10px] font-medium text-slate-500 sm:text-[11px]">
            Total
          </p>
          <p className="mt-0.5 truncate font-num text-[11px] font-bold text-slate-900 sm:text-sm">
            {formatCurrency(projection.totalReturnCents, true)}
          </p>
        </div>
      </div>

      <p className="mt-3.5 text-xs text-slate-500">
        <span className="font-semibold text-slate-700">{meta.categoryLabel}</span>{" "}
        • {plan.durationDays} jours • {plan.liquidityLabel}
      </p>

      <Link
        href={targetHref}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98]"
      >
        <span>
          {quantity > 1
            ? `Activer ${quantity}× ${meta.shortName} (${formatFcfaNumber(totalFcfa)} FCFA)`
            : `Activer ${meta.shortName} — ${formatFcfaNumber(unitFcfa)} FCFA`}
        </span>
        <ArrowRight className="h-4 w-4 shrink-0" />
      </Link>
    </div>
  );
}
