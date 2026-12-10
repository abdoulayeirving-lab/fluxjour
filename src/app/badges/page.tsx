import {
  Award,
  BookOpen,
  CalendarCheck,
  CircleCheck,
  Clock,
  Coins,
  Crown,
  Flame,
  Gem,
  GraduationCap,
  Landmark,
  Layers,
  Medal,
  PiggyBank,
  Receipt,
  ReceiptText,
  FileText,
  Rocket,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { getUserBadges, type SerializedBadge } from "@/lib/badges";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cn, formatDateFR } from "@/lib/format";

export const dynamic = "force-dynamic";

const ICONS: Record<string, LucideIcon> = {
  Sparkles,
  PiggyBank,
  Rocket,
  TrendingUp,
  Send,
  CircleCheck,
  Coins,
  Landmark,
  Crown,
  Wallet,
  Gem,
  Receipt,
  ReceiptText,
  FileText,
  Clock,
  Zap,
  Medal,
  Flame,
  Trophy,
  Layers,
  CalendarCheck,
  ShieldCheck,
  Scale,
  Award,
  BookOpen,
  GraduationCap,
  Target,
};

function BadgeIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Award;
  return <Icon className={className} />;
}

const CATEGORY_ORDER = [
  "Démarrage",
  "Investissement",
  "Retraits",
  "Assiduité",
  "Diversification",
  "Apprentissage",
];

export default async function BadgesPage() {
  const user = await getCurrentUser();

  let badges: SerializedBadge[] = [];
  let earnedCount = 0;
  let totalCount = 0;

  if (user) {
    const result = await getUserBadges(user.id);
    badges = result.badges;
    earnedCount = result.earnedCount;
    totalCount = result.totalCount;
  } else {
    const { BADGE_CATALOG } = await import("@/lib/badges");
    badges = BADGE_CATALOG.map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      icon: b.icon,
      category: b.category,
      requirement: b.requirement,
      earned: false,
      earnedAt: null,
      progress: null,
    }));
    totalCount = badges.length;
  }

  const grouped = CATEGORY_ORDER.map((category) => ({
    category,
    badges: badges.filter((b) => b.category === category),
  })).filter((g) => g.badges.length > 0);

  const overallPercent =
    totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={user ? isAdminUser(user) : false} />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl space-y-6 px-3.5 py-5 sm:px-6 md:py-8 lg:px-8">
          {/* Hero */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
                  <Award className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
                    Mon parcours et mes badges
                  </h1>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    Suivez vos progrès dans l&apos;application et votre
                    apprentissage. Les badges récompensent aussi la régularité
                    et la compréhension, pas seulement les opérations.
                  </p>
                </div>
              </div>
              {user && (
                <div className="w-full sm:w-56">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">
                      {earnedCount} / {totalCount} badges
                    </span>
                    <span className="font-num font-semibold text-slate-700">
                      {overallPercent} %
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all"
                      style={{ width: `${overallPercent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
            {!user && (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
                Catalogue complet.{" "}
                <Link href="/login" className="font-semibold text-emerald-700 hover:text-emerald-800">
                  Connectez-vous
                </Link>{" "}
                pour suivre vos badges débloqués et votre progression.
              </p>
            )}
          </section>

          {/* Catégories */}
          {grouped.map(({ category, badges: catBadges }) => {
            const earnedInCat = catBadges.filter((b) => b.earned).length;
            return (
              <section key={category} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold tracking-tight text-slate-900">
                    {category}
                  </h2>
                  <span className="text-xs font-medium text-slate-500">
                    {earnedInCat} / {catBadges.length}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {catBadges.map((badge) => (
                    <BadgeCard key={badge.id} badge={badge} />
                  ))}
                </div>
              </section>
            );
          })}

          {/* Centre d'apprentissage promo */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center sm:p-6">
            <p className="text-sm font-semibold text-slate-900">
              Continuer mon apprentissage
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Des articles courts et des quiz vous aident à comprendre votre
              activité et les notions financières.
            </p>
            <Link
              href="/apprentissage"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Ouvrir le centre d&apos;apprentissage
            </Link>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function BadgeCard({ badge }: { badge: SerializedBadge }) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 transition-all",
        badge.earned
          ? "border-amber-200 bg-gradient-to-br from-amber-50/80 to-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          : "border-slate-200 bg-white opacity-80"
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            badge.earned
              ? "bg-amber-500 text-white shadow-sm shadow-amber-600/30"
              : "bg-slate-100 text-slate-400"
          )}
        >
          <BadgeIcon name={badge.icon} className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p
              className={cn(
                "truncate text-sm font-bold",
                badge.earned ? "text-slate-900" : "text-slate-600"
              )}
            >
              {badge.name}
            </p>
            {badge.earned ? (
              <CircleCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">
                Verrouillé
              </span>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {badge.description}
          </p>
        </div>
      </div>

      <div className="mt-3 border-t border-slate-100 pt-3">
        <p className="text-[11px] font-medium text-slate-500">
          Condition : {badge.requirement}
        </p>
        {badge.earned ? (
          <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">
            Débloqué
            {badge.earnedAt ? ` le ${formatDateFR(badge.earnedAt)}` : ""}
          </p>
        ) : badge.progress ? (
          <div className="mt-1.5">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-num">
                {badge.progress.current} / {badge.progress.target}
              </span>
              <span className="font-num">{badge.progress.percent} %</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-amber-400 transition-all"
                style={{ width: `${badge.progress.percent}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
