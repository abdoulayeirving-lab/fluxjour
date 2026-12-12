import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  Crown,
  FileSpreadsheet,
  Lock,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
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

export default async function HomePage() {
  const [user, plans] = await Promise.all([getCurrentUser(), getPlans()]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <SiteHeader user={user} />

      <main>
        {/* Hero Section */}
        <section className="border-b border-slate-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-12">
              <div className="space-y-4 sm:space-y-6 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-[11px] font-semibold text-emerald-800 sm:px-3.5 sm:py-1.5 sm:text-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  100 % FCFA • Retrait 24h • 0 FCFA frais
                </div>

                <h1 className="text-[29px] font-extrabold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-5xl lg:text-[52px] lg:leading-[1.06]">
                  Investissez sur les{" "}
                  <span className="text-emerald-600">
                    géants du web.
                  </span>{" "}
                  Retirez chaque jour.
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-lg">
                  <strong className="font-semibold text-slate-900">
                    10 packs fixes (D1 à D10)
                  </strong>{" "}
                  de{" "}
                  <strong className="font-semibold text-slate-900">
                    3 000 F
                  </strong>{" "}
                  à{" "}
                  <strong className="font-semibold text-slate-900">
                    2 000 000 F
                  </strong>{" "}
                  avec retrait quotidien via Mobile Money ou banque.
                </p>

                {/* Single-row swipeable platform brand bar on phones */}
                <div className="-mx-3.5 flex items-center gap-2 overflow-x-auto px-3.5 py-0.5 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
                  {plans.map((p) => {
                    const pMeta = getPlatformMeta(p.slug, p.name);
                    return (
                      <Link
                        key={p.id}
                        href="/plans"
                        title={`${pMeta.code} • ${p.name} — ${formatCurrency(p.minAmountCents)}`}
                        className="shrink-0"
                      >
                        <PlatformBadge
                          slug={p.slug}
                          size="sm"
                          className="transition-transform hover:-translate-y-0.5 active:scale-95"
                        />
                      </Link>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  {user ? (
                    <Link
                      href="/dashboard"
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.98]"
                    >
                      <span>Mon tableau de bord</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/register"
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.98]"
                      >
                        <span>Ouvrir un compte gratuit</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <DemoLoginButton
                        label="Tester le compte démo"
                        variant="secondary"
                        className="h-12 w-full rounded-xl px-5 sm:w-auto"
                      />
                    </>
                  )}
                </div>

                {/* Key factual strip */}
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 sm:max-w-xl sm:gap-6 sm:rounded-none sm:border-0 sm:border-t sm:bg-transparent sm:p-0 sm:pt-7">
                  <div>
                    <p className="font-num text-[13px] font-extrabold tracking-tight text-slate-900 sm:text-xl">
                      900–650k F
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">
                      Retrait / jour
                    </p>
                  </div>
                  <div className="border-l border-slate-200/80 pl-2 sm:border-0 sm:pl-0">
                    <p className="font-num text-[13px] font-extrabold tracking-tight text-slate-900 sm:text-xl">
                      3 000 F
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">
                      D1 • TikTok
                    </p>
                  </div>
                  <div className="border-l border-slate-200/80 pl-2 sm:border-0 sm:pl-0">
                    <p className="font-num text-[13px] font-extrabold tracking-tight text-emerald-600 sm:text-xl">
                      0 FCFA
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">
                      Frais retrait
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <YieldSimulator plans={plans} isAuthenticated={Boolean(user)} compact />
              </div>
            </div>
          </div>
        </section>

        {/* How it works + custom editorial studio image */}
        <section className="mx-auto max-w-7xl px-3.5 py-10 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-50">
                  <Image
                    src="/images/hero-finance.png"
                    alt="Croissance quotidienne progressive du capital sur FluxJour"
                    fill
                    priority
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 42vw"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between px-2 py-1 text-xs">
                  <span className="font-semibold text-slate-800">
                    Cycle automatisé 24 heures
                  </span>
                  <span className="font-num font-semibold text-emerald-700">
                    Liquide 7j/7
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-7 lg:pl-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Fonctionnement transparent
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Trois étapes pour recevoir vos retraits chaque jour
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {
                    step: "01",
                    icon: Wallet,
                    title: "Alimentez",
                    desc: "Déposez en FCFA par Mobile Money, virement bancaire ou carte dès 1 000 FCFA.",
                  },
                  {
                    step: "02",
                    icon: CalendarClock,
                    title: "Choisissez",
                    desc: "Activez un pack fixe de 3 000 FCFA (D1 TikTok) à 2 000 000 FCFA (D10 Amazon).",
                  },
                  {
                    step: "03",
                    icon: ArrowUpRight,
                    title: "Retirez / jour",
                    desc: "Encaissez vos intérêts quotidiens vers votre solde ou votre compte externe sans frais.",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="font-num text-xs font-bold text-slate-400">
                          {item.step}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-bold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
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
                  Packs D1 à D7 (FCFA)
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:mt-1.5 sm:text-3xl">
                  Choisissez votre plateforme
                </h2>
              </div>
              <Link
                href="/plans"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-emerald-700 hover:text-emerald-800 sm:text-sm"
              >
                <span>Grille</span>
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
              {plans.map((plan) => {
                const meta = getPlatformMeta(plan.slug, plan.name);
                const href = user
                  ? `/dashboard?investPlan=${encodeURIComponent(plan.slug)}`
                  : `/register?investPlan=${encodeURIComponent(plan.slug)}`;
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
                        Retrait / jour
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
                      className={cn(
                        "mt-3 inline-flex h-10 items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-bold transition-all active:scale-95 sm:mt-4 sm:gap-1.5 sm:px-3.5",
                        plan.isFeatured
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : isTopTier
                            ? "bg-slate-900 text-white hover:bg-slate-800"
                            : "border border-slate-200 bg-slate-900 text-white sm:bg-white sm:text-slate-900 sm:hover:bg-slate-50"
                      )}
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

        {/* Liquidity & Control Section with second editorial image */}
        <section className="mx-auto max-w-7xl px-3.5 py-10 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Contrôle total de votre liquidité
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Vos fonds restent lisibles, traçables et disponibles
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Contrairement aux placements opaques qui bloquent votre
                  trésorerie, FluxJour vous permet de retirer chaque jour vos
                  rendements et même de clôturer un plan de manière anticipée en
                  cas de besoin.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  {
                    icon: RotateCcw,
                    title: "Retrait anticipé du capital",
                    desc: "Récupérez votre capital vers votre solde en un clic (0 % de frais sur D1 TikTok).",
                  },
                  {
                    icon: FileSpreadsheet,
                    title: "Relevé complet & export CSV",
                    desc: "Chaque dépôt, versement quotidien et retrait dispose d'une référence unique.",
                  },
                  {
                    icon: Lock,
                    title: "Transactions atomiques",
                    desc: "Vérification serveur stricte des cycles de 24h et protection anti-double retrait.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Multi-canaux de retrait",
                    desc: "Mobile Money instantané (Wave, Orange, MTN, Moov), virement bancaire ou carte.",
                  },
                ].map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div key={feat.title} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {feat.title}
                        </h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                          {feat.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <Image
                  src="/images/security-vault.png"
                  alt="Architecture sécurisée et liquidité quotidienne FluxJour"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
              </div>
            </div>
          </div>

          {/* Crisp bottom call-to-action */}
          {!user && (
            <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-2xl bg-slate-900 px-6 py-9 text-center text-white sm:flex-row sm:px-10 sm:text-left">
              <div>
                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                  Prêt à tester les retraits quotidiens ?
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Ouvrez un espace gratuit ou explorez immédiatement notre
                  compte démo déjà approvisionné.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
                <DemoLoginButton
                  label="Compte démo"
                  variant="emerald"
                  className="rounded-xl px-5 py-3"
                />
                <Link
                  href="/register"
                  className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
                >
                  S&apos;inscrire
                </Link>
              </div>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
