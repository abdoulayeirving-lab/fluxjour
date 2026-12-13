import Link from "next/link";
import type { Metadata } from "next";
import {
  BookOpen,
  CheckCircle2,
  CircleDashed,
  GraduationCap,
  Sparkles,
  Target,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import {
  LEARNING_ARTICLES,
  LEARNING_CATEGORIES,
  LEARNING_TOTAL_ARTICLES,
} from "@/lib/learning";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cn } from "@/lib/format";
import { db } from "@/db";
import { learningProgress } from "@/db/schema";
import { eq } from "drizzle-orm";
import { safeEvaluateBadges } from "@/lib/badges";

export const metadata: Metadata = {
  title: "Centre d’apprentissage financier",
  description:
    "Articles pédagogiques sur les bases de l’investissement, les rendements, les risques, les retraits et la sécurité.",
  alternates: {
    canonical: "/apprentissage",
  },
};

export const dynamic = "force-dynamic";

interface ProgressEntry {
  readAt: string | null;
  quizPassed: boolean;
  quizScore: number;
  quizTotal: number;
}

export default async function LearningCenterPage() {
  const user = await getCurrentUser();

  const progressMap = new Map<string, ProgressEntry>();

  if (user) {
    try {
      await safeEvaluateBadges(user.id);
    } catch {
      /* non bloquant */
    }
    const rows = await db
      .select()
      .from(learningProgress)
      .where(eq(learningProgress.userId, user.id));
    for (const r of rows) {
      progressMap.set(r.articleId, {
        readAt: r.readAt ? new Date(r.readAt).toISOString() : null,
        quizPassed: r.quizPassed,
        quizScore: r.quizScore,
        quizTotal: r.quizTotal,
      });
    }
  }

  const readCount = [...progressMap.values()].filter((p) => p.readAt).length;
  const quizPassedCount = [...progressMap.values()].filter((p) => p.quizPassed).length;
  const totalQuiz = LEARNING_ARTICLES.filter((a) => a.quiz.length > 0).length;
  const progressPercent =
    LEARNING_TOTAL_ARTICLES > 0
      ? Math.round((readCount / LEARNING_TOTAL_ARTICLES) * 100)
      : 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={user ? isAdminUser(user) : false} />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl space-y-6 px-3.5 py-5 sm:px-6 md:py-8 lg:px-8">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
            <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10 bg-emerald-400/15" />
            <div className="relative max-w-2xl">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                <Sparkles className="h-3.5 w-3.5" />
                Centre d&apos;apprentissage
              </p>
              <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                Apprenez, progressez, débloquez des badges
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                Des articles courts et des quiz pour comprendre l&apos;investissement,
                le fonctionnement de FluxJour, vos renouvellements, vos retraits et
                votre sécurité. Chaque article lu et quiz réussi compte.
              </p>

              {user && (
                <div className="mt-5 max-w-md">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>
                      {readCount} / {LEARNING_TOTAL_ARTICLES} articles lus
                    </span>
                    <span className="font-num">{progressPercent} %</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {quizPassedCount} / {totalQuiz} quiz réussis •{" "}
                    <Link href="/badges" className="font-semibold text-emerald-300 hover:text-emerald-200">
                      Voir mes badges →
                    </Link>
                  </p>
                </div>
              )}

              {!user && (
                <p className="mt-4 text-xs text-slate-400">
                  <Link href="/login" className="font-semibold text-emerald-300 hover:text-emerald-200">
                    Connectez-vous
                  </Link>{" "}
                  pour suivre votre progression et débloquer des badges. Vous pouvez
                  déjà lire tous les articles.
                </p>
              )}
            </div>
          </section>

          {/* Catégories + articles */}
          {LEARNING_CATEGORIES.map((category) => {
            const articles = LEARNING_ARTICLES.filter((a) => a.category === category);
            if (articles.length === 0) return null;
            return (
              <section key={category} className="space-y-3">
                <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-slate-900">
                  <BookOpen className="h-4 w-4 text-emerald-600" />
                  {category}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {articles.map((article) => {
                    const p = progressMap.get(article.slug);
                    const read = Boolean(p?.readAt);
                    const quizPassed = Boolean(p?.quizPassed);
                    return (
                      <Link
                        key={article.slug}
                        href={`/apprentissage/${article.slug}`}
                        className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-emerald-300 hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {article.readingMinutes} min
                          </span>
                          {user && read ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <CircleDashed className="h-4 w-4 shrink-0 text-slate-300" />
                          )}
                        </div>
                        <h3 className="mt-2.5 text-sm font-bold leading-snug text-slate-900 group-hover:text-emerald-700">
                          {article.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-500">
                          {article.summary}
                        </p>
                        {user && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            {read ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                Lu
                              </span>
                            ) : (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                À lire
                              </span>
                            )}
                            {article.quiz.length > 0 &&
                              (quizPassed ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                  <Target className="h-3 w-3" />
                                  Quiz réussi
                                </span>
                              ) : (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                  Quiz disponible
                                </span>
                              ))}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Badges promo */}
          <section
            className={cn(
              "rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 sm:p-6"
            )}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Des badges pour vos efforts
                  </h2>
                  <p className="mt-1 max-w-xl text-xs text-slate-600">
                    Les badges « Apprentissage » se débloquent au fil de vos articles
                    lus et de vos quiz réussis — en plus des badges investissement,
                    retraits, assiduité et diversification.
                  </p>
                </div>
              </div>
              <Link
                href="/badges"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Voir mes badges
                <Sparkles className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
