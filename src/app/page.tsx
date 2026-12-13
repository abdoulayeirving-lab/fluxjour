import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Crown } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getPlans } from "@/lib/portfolio";
import { cn, formatCurrency, formatRateBps } from "@/lib/format";
import { computePlanProjection } from "@/lib/yield";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { YieldSimulator } from "@/components/yield-simulator";
import { DemoLoginButton } from "@/components/demo-login-button";
import { getPlatformMeta, PlatformBadge } from "@/components/platform-badge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    title: "FluxJour — Simulation d’investissement en FCFA",
    description:
      "Découvrez la plateforme de démonstration FluxJour : packs fictifs, rendements simulés et suivi de portefeuille en FCFA. Aucun paiement ni transfert d'argent réel.",
    siteName: "FluxJour",
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "FluxJour",
  url: "https://fluxjour.vercel.app/",
};

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  const plans = await getPlans();

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20 text-slate-900 md:pb-0">
      <SiteHeader user={null} />

      <main>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {/* Hero Section */}
        <section className="border-b border-slate-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-12">
              <div className="space-y-4 sm:space-y-6 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-[11px] font-semibold text-emerald-800 sm:px-3.5 sm:py-1.5 sm:text-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Plans en FCFA • Taux fixes • Cycle de 24 h
                </div>

                <h1 className="text-[29px] font-extrabold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-5xl lg:text-[52px] lg:leading-[1.06]">
                  Comparez vos plans et suivez votre{" "}
                  <span className="text-emerald-600">revenu estimé.</span>
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-lg">
                  Consultez les plans disponibles et leur projection indicative,
                  puis gérez vos investissements dans votre espace personnel.
                </p>

                <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <Link
                    href="/register"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.98]"
                  >
                    <span>Créer un compte</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <DemoLoginButton
                    label="Tester le compte démo"
                    variant="secondary"
                    className="h-12 w-full rounded-xl px-5 sm:w-auto"
                  />
                </div>
              </div>

              <div className="lg:col-span-6">
                <YieldSimulator plans={plans} isAuthenticated={false} compact />
              </div>
            </div>
          </div>
        </section>

        {/* Plans Preview Grid */}
        <section className="border-y border-slate-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-3.5 py-10 sm:px-6 sm:py-20 lg:px-8">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 sm:text-xs">
                  Plans FluxJour en FCFA
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:mt-1.5 sm:text-3xl">
                  Comparez les plans
                </h2>
                <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-500 sm:text-sm">
                  Les montants sont des projections indicatives calculées selon
                  le taux fixe de chaque plan.
                </p>
              </div>
              <Link
                href="/plans"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-emerald-700 hover:text-emerald-800 sm:text-sm"
              >
                <span>Tous les plans</span>
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
              {plans.map((plan) => {
                const meta = getPlatformMeta(plan.slug, plan.name);
                const href = `/register?investPlan=${encodeURIComponent(plan.slug)}`;
                const isVip = plan.sortOrder >= 8;
                const isTopTier = plan.slug === "amazon";
                const proj = computePlanProjection(
                  plan.minAmountCents,
                  plan.dailyRateBps,
                  plan.durationDays
                );
                return (
                  <div
                    key={plan.id}
                    className={cn(
                      "flex min-w-0 flex-col rounded-2xl border p-3.5 transition-all sm:p-5",
                      plan.isFeatured
                        ? "border-emerald-500/80 bg-emerald-50/25 shadow-sm ring-1 ring-emerald-500/25"
                        : isTopTier
                          ? "border-slate-900 bg-white shadow-sm ring-1 ring-slate-900/15"
                          : isVip
                            ? "border-slate-300 bg-slate-50/50 hover:border-slate-400"
                            : "border-slate-200 bg-white hover:border-slate-300"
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
                          <Crown className="h-2.5 w-2.5 shrink-0 text-emerald-400" />
                          <span className="max-w-[52px] truncate sm:max-w-none">{plan.riskLevel}</span>
                        </span>
                      ) : (
                        <span className="font-num text-[9.5px] font-bold text-slate-400 sm:text-[10px]">
                          {plan.durationDays}j
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 flex items-center gap-1 text-sm font-bold tracking-tight text-slate-900 sm:mt-3.5 sm:gap-1.5 sm:text-base">
                      <span className="font-num shrink-0 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-bold text-slate-700 sm:px-1.5 sm:text-[11px]">
                        {meta.code}
                      </span>
                      <span className="truncate">{plan.name}</span>
                    </h3>
                    <p className="mt-0.5 hidden truncate text-[11px] text-slate-500 sm:block">
                      {meta.sector}
                    </p>

                    <div className="mt-2.5 border-t border-slate-100 pt-2.5 sm:mt-3.5 sm:pt-3">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400 sm:text-[10px]">
                        Investir
                      </p>
                      <p className="truncate font-num text-sm font-extrabold tracking-tight text-slate-900 sm:text-xl">
                        {formatCurrency(plan.minAmountCents)}
                      </p>
                    </div>

                    <div className="mt-2 rounded-xl border border-emerald-200/70 bg-emerald-50/80 px-2.5 py-1.5 sm:mt-2.5">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-emerald-800/75 sm:text-[9.5px]">
                        Projection / jour
                      </p>
                      <p className="truncate font-num text-xs font-extrabold text-emerald-700 sm:text-sm">
                        +{formatCurrency(proj.dailyPayoutCents)}
                      </p>
                      <p className="font-num text-[9.5px] text-emerald-800/75 sm:text-[10px]">
                        {formatRateBps(plan.dailyRateBps)} • {plan.durationDays}j
                      </p>
                    </div>

                    <ul className="mt-3 hidden flex-1 space-y-1.5 text-[11.5px] text-slate-600 sm:block">
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>
                          Gains :{" "}
                          <strong className="font-num text-slate-900">
                            +{formatCurrency(proj.totalYieldCents, true)}
                          </strong>
                        </span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>Capital rendu en fin de cycle</span>
                      </li>
                    </ul>

                    <Link
                      href={href}
                      className="mt-3 inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2.5 text-xs font-bold text-white transition-all hover:bg-emerald-700 active:scale-95 sm:mt-4 sm:gap-1.5 sm:px-3.5"
                    >
                      <span>Investir</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

      </main>

      <SiteFooter />
    </div>
  );
}
