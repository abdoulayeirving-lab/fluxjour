"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Crown, ShieldCheck } from "lucide-react";
import type { SerializedPlan } from "@/lib/portfolio";
import { cn, formatCurrency, formatRateBps } from "@/lib/format";
import { computePlanProjection } from "@/lib/yield";
import { DepositModal, InvestModal } from "@/components/action-modals";
import { YieldSimulator } from "@/components/yield-simulator";
import { getPlatformMeta, PlatformBadge } from "@/components/platform-badge";

interface PlansClientProps {
  plans: SerializedPlan[];
  isAuthenticated: boolean;
  initialBalanceCents: number;
}

export function PlansClient({
  plans,
  isAuthenticated,
  initialBalanceCents,
}: PlansClientProps) {
  const router = useRouter();
  const [balanceCents, setBalanceCents] = useState(initialBalanceCents);
  const [investOpen, setInvestOpen] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | undefined>(
    undefined
  );

  async function refreshBalance() {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.user) {
        setBalanceCents(Number(data.user.availableBalanceCents));
      }
    }
    router.refresh();
  }

  function handleChoosePlan(plan: SerializedPlan) {
    if (!isAuthenticated) {
      router.push(`/register?investPlan=${encodeURIComponent(plan.slug)}`);
      return;
    }
    setSelectedPlanId(plan.id);
    setInvestOpen(true);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3.5 py-5 sm:px-6 md:space-y-10 md:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3.5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 sm:text-xs">
            Packs D1 à D10 • 100 % FCFA
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            De 3 000 F à 2 000 000 F
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:mt-2.5 sm:text-base">
            Sélectionnez votre pack TikTok, Snapchat, WhatsApp, Facebook,
            Instagram, X, YouTube, Chrome, Google ou Amazon et retirez vos gains
            chaque jour sans frais.
          </p>
        </div>

        {isAuthenticated && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:shrink-0">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Solde disponible
              </p>
              <p className="font-num text-base font-extrabold text-slate-900 sm:text-lg">
                {formatCurrency(balanceCents)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDepositOpen(true)}
              className="h-9 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white active:scale-95 transition-transform md:border md:border-slate-200 md:bg-slate-50 md:text-slate-800 md:hover:bg-slate-100"
            >
              + Déposer
            </button>
          </div>
        )}
      </div>

      {/* 7 Fixed-Price Pack Cards (compact 2-col on mobile, 4-col on xl) */}
      <div
        className={cn(
          "grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4",
          plans.length === 1
            ? "lg:grid-cols-1 max-w-2xl"
            : plans.length === 2
              ? "lg:grid-cols-2"
              : plans.length <= 4
                ? "xl:grid-cols-2"
                : "xl:grid-cols-4"
        )}
      >
        {plans.map((plan) => {
          const meta = getPlatformMeta(plan.slug, plan.name);
          const proj = computePlanProjection(
            plan.minAmountCents,
            plan.dailyRateBps,
            plan.durationDays
          );
          const isVip = plan.sortOrder >= 5;
          const isTopTier = plan.slug === "vip8-honor-magic-v10";

          return (
            <article
              key={plan.id}
              className={cn(
                "flex min-w-0 flex-col rounded-2xl border p-3.5 transition-all sm:p-5",
                plan.isFeatured
                  ? "border-emerald-500/80 bg-emerald-50/25 shadow-sm ring-1 ring-emerald-500/30"
                  : isTopTier
                    ? "border-slate-900 bg-white shadow-sm ring-1 ring-slate-900/15"
                    : isVip
                      ? "border-slate-300 bg-slate-50/40 shadow-[0_1px_3px_rgba(15,23,42,0.06)] hover:border-slate-400"
                      : "border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300"
              )}
            >
              <div className="flex items-start justify-between gap-1.5">
                <PlatformBadge slug={plan.slug} size="sm" className="sm:hidden" />
                <PlatformBadge slug={plan.slug} size="md" className="hidden sm:inline-flex" />
                {plan.isFeatured ? (
                  <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white sm:px-2 sm:text-[10px]">
                    Top
                  </span>
                ) : isVip ? (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] font-semibold text-white sm:gap-1 sm:px-2 sm:text-[10px]">
                    <Crown className="h-2.5 w-2.5 text-emerald-400 shrink-0" />
                    <span className="truncate max-w-[54px] sm:max-w-none">{plan.riskLevel}</span>
                  </span>
                ) : (
                  <span className="font-num rounded-md bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-500 sm:px-2 sm:text-[10px]">
                    {plan.durationDays}j
                  </span>
                )}
              </div>

              <h2 className="mt-2.5 flex items-center gap-1 text-sm font-bold tracking-tight text-slate-900 sm:mt-3.5 sm:gap-1.5 sm:text-base">
                <span className="font-num shrink-0 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-bold text-slate-700 sm:px-1.5 sm:text-[11px]">
                  {meta.code}
                </span>
                <span className="truncate">{plan.name}</span>
              </h2>
              <p className="mt-0.5 hidden truncate text-[11px] text-slate-500 sm:block">
                {meta.sector}
              </p>

              {/* Prominent exact fixed price */}
              <div className="mt-2.5 border-t border-slate-200/70 pt-2.5 sm:mt-3.5 sm:pt-3.5">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400 sm:text-[10px]">
                  Investir
                </p>
                <p className="mt-0.5 truncate font-num text-sm font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  {formatCurrency(plan.minAmountCents)}
                </p>
              </div>

              {/* Exact daily payout box */}
              <div className="mt-2 rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-2.5 py-1.5 sm:mt-3 sm:px-3 sm:py-2">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-emerald-800/75 sm:text-[9.5px]">
                  Retrait / jour
                </p>
                <p className="truncate font-num text-xs font-extrabold text-emerald-700 sm:text-sm">
                  +{formatCurrency(proj.dailyPayoutCents)}
                </p>
                <p className="font-num text-[9.5px] font-medium text-emerald-800/75 sm:text-[10.5px]">
                  {formatRateBps(plan.dailyRateBps)} • {plan.durationDays} j
                </p>
              </div>

              <ul className="mt-3 hidden flex-1 space-y-1.5 text-[11.5px] text-slate-600 sm:block">
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    Gains :{" "}
                    <strong className="font-num text-slate-900">
                      +{formatCurrency(proj.totalYieldCents, true)}
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    Total :{" "}
                    <strong className="font-num text-slate-900">
                      {formatCurrency(proj.totalReturnCents, true)}
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    Sortie :{" "}
                    {plan.earlyExitFeeBps === 0
                      ? "0 % frais"
                      : `${formatRateBps(plan.earlyExitFeeBps)} frais`}
                  </span>
                </li>
              </ul>

              <button
                type="button"
                onClick={() => handleChoosePlan(plan)}
                className={cn(
                  "mt-3 inline-flex h-10 w-full items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-bold transition-all active:scale-95 sm:mt-4 sm:gap-1.5 sm:px-3.5",
                  plan.isFeatured
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                )}
              >
                <span>Choisir</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </article>
          );
        })}
      </div>

      {/* Comparison Matrix (compact tap list on mobile, full matrix on md+) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            Grille D1–D10 (FCFA)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Touchez une ligne pour investir immédiatement.
          </p>
        </div>

        {/* Mobile compact 3-column table */}
        <div className="divide-y divide-slate-100 md:hidden">
          <div className="grid grid-cols-12 bg-slate-50/80 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <span className="col-span-5">Plateforme</span>
            <span className="col-span-4 text-right">Invest.</span>
            <span className="col-span-3 text-right">/ jour</span>
          </div>
          {plans.map((p) => {
            const meta = getPlatformMeta(p.slug, p.name);
            const proj = computePlanProjection(
              p.minAmountCents,
              p.dailyRateBps,
              p.durationDays
            );
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleChoosePlan(p)}
                className={cn(
                  "grid w-full grid-cols-12 items-center px-4 py-3 text-left transition-colors active:bg-slate-100",
                  p.isFeatured && "bg-emerald-50/40"
                )}
              >
                <span className="col-span-5 flex min-w-0 items-center gap-2">
                  <PlatformBadge slug={p.slug} size="xs" />
                  <span className="truncate text-xs font-bold text-slate-900">
                    <span className="font-num text-[10px] text-slate-400">
                      {meta.code}
                    </span>{" "}
                    {p.name}
                  </span>
                </span>
                <span className="col-span-4 text-right font-num text-xs font-semibold text-slate-800 whitespace-nowrap">
                  {formatCurrency(p.minAmountCents).replace(" FCFA", "")} F
                </span>
                <span className="col-span-3 text-right font-num text-xs font-extrabold text-emerald-700 whitespace-nowrap">
                  +{formatCurrency(proj.dailyPayoutCents).replace(" FCFA", "")} F
                </span>
              </button>
            );
          })}
        </div>

        {/* Desktop full 9-column table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-6 pr-4">Code &amp; Smartphone</th>
                <th className="px-4 py-3.5 text-right">Investissement</th>
                <th className="px-4 py-3.5 text-right">Retrait / jour</th>
                <th className="px-4 py-3.5 text-right">Taux / jour</th>
                <th className="px-4 py-3.5 text-right">Durée</th>
                <th className="px-4 py-3.5 text-right">Gains totaux</th>
                <th className="px-4 py-3.5 text-right">Total perçu</th>
                <th className="px-4 py-3.5 text-right">Sortie</th>
                <th className="py-3.5 pl-4 pr-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {plans.map((p) => {
                const meta = getPlatformMeta(p.slug, p.name);
                const proj = computePlanProjection(
                  p.minAmountCents,
                  p.dailyRateBps,
                  p.durationDays
                );
                return (
                  <tr
                    key={p.id}
                    className={cn(
                      "transition-colors hover:bg-slate-50/80",
                      p.isFeatured && "bg-emerald-50/30"
                    )}
                  >
                    <td className="py-3.5 pl-6 pr-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5">
                        <PlatformBadge slug={p.slug} size="sm" />
                        <div>
                          <p className="flex items-center gap-1.5 font-semibold text-slate-900 leading-tight">
                            <span className="font-num rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                              {meta.code}
                            </span>
                            <span>{p.name}</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {meta.sector}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-num font-bold text-slate-900 whitespace-nowrap">
                      {formatCurrency(p.minAmountCents)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-num font-bold text-emerald-700 whitespace-nowrap">
                      +{formatCurrency(proj.dailyPayoutCents)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-num text-slate-600 whitespace-nowrap">
                      {formatRateBps(p.dailyRateBps)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-num text-slate-700 whitespace-nowrap">
                      {p.durationDays} j
                    </td>
                    <td className="px-4 py-3.5 text-right font-num font-semibold text-emerald-700 whitespace-nowrap">
                      +{formatCurrency(proj.totalYieldCents)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-num font-semibold text-slate-900 whitespace-nowrap">
                      {formatCurrency(proj.totalReturnCents)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-num text-xs text-slate-600 whitespace-nowrap">
                      {p.earlyExitFeeBps === 0 ? "0 %" : formatRateBps(p.earlyExitFeeBps)}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleChoosePlan(p)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-slate-300 hover:bg-slate-50"
                      >
                        Choisir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Simulator */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-4 lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Cumulable de 1 à 10 packs • 100 % FCFA
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Simulez vos revenus quotidiens selon le nombre de packs
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Commencez avec un seul pack TikTok à 3 000 FCFA ou combinez
            plusieurs packs Instagram, YouTube, Chrome, Google ou Amazon. Vos
            retraits quotidiens sont accessibles sans frais via Mobile
            Money, virement bancaire ou carte.
          </p>
        </div>
        <div className="lg:col-span-7">
          <YieldSimulator plans={plans} isAuthenticated={isAuthenticated} />
        </div>
      </div>

      {isAuthenticated && (
        <>
          <InvestModal
            open={investOpen}
            onClose={() => setInvestOpen(false)}
            plans={plans}
            initialPlanId={selectedPlanId}
            availableBalanceCents={balanceCents}
            onOpenDeposit={() => setDepositOpen(true)}
            onSuccess={async () => {
              await refreshBalance();
              router.push("/dashboard");
            }}
          />
          <DepositModal
            open={depositOpen}
            onClose={() => setDepositOpen(false)}
            onSuccess={refreshBalance}
          />
        </>
      )}
    </div>
  );
}
