import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, GraduationCap } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { getLearningArticle, LEARNING_ARTICLES } from "@/lib/learning";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LearningArticleClient } from "@/components/learning-article-client";
import { db } from "@/db";
import { learningProgress } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getLearningArticle(slug);

  if (!article) {
    return {
      title: "Article introuvable",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return {
    title: article.title,
    description: article.summary,
    alternates: {
      canonical: `/apprentissage/${article.slug}`,
    },
  };
}

export default async function LearningArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getLearningArticle(slug);
  if (!article) notFound();

  const user = await getCurrentUser();

  let initialProgress: {
    readAt: string | null;
    quizScore: number;
    quizTotal: number;
    quizPassed: boolean;
  } | null = null;

  if (user) {
    const [row] = await db
      .select()
      .from(learningProgress)
      .where(
        and(
          eq(learningProgress.userId, user.id),
          eq(learningProgress.articleId, article.slug)
        )
      )
      .limit(1);
    if (row) {
      initialProgress = {
        readAt: row.readAt ? new Date(row.readAt).toISOString() : null,
        quizScore: row.quizScore,
        quizTotal: row.quizTotal,
        quizPassed: row.quizPassed,
      };
    }
  }

  // Article précédent / suivant
  const idx = LEARNING_ARTICLES.findIndex((a) => a.slug === article.slug);
  const prev = idx > 0 ? LEARNING_ARTICLES[idx - 1] : null;
  const next = idx >= 0 && idx < LEARNING_ARTICLES.length - 1 ? LEARNING_ARTICLES[idx + 1] : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={user ? isAdminUser(user) : false} />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl space-y-6 px-3.5 py-5 sm:px-6 md:py-8">
          {/* Fil d'Ariane */}
          <nav aria-label="Fil d'Ariane" className="flex items-center gap-2 text-xs text-slate-500">
            <Link href="/apprentissage" className="font-semibold hover:text-slate-900">
              Centre d&apos;apprentissage
            </Link>
            <span>/</span>
            <span className="truncate">{article.category}</span>
          </nav>

          <header>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <GraduationCap className="h-3.5 w-3.5" />
              {article.category}
            </p>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {article.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              {article.summary}
            </p>
            <div className="mt-3 flex items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {article.readingMinutes} min de lecture
              </span>
              {article.quiz.length > 0 && (
                <>
                  <span>•</span>
                  <span>
                    {article.quiz.length} question
                    {article.quiz.length > 1 ? "s" : ""}
                  </span>
                </>
              )}
            </div>
          </header>

          {/* Corps */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-7">
            {article.content.map((para, i) => (
              <p key={i} className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                {para}
              </p>
            ))}
          </div>

          {/* Points clés */}
          {article.keyPoints.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
              <h2 className="text-sm font-bold tracking-tight text-slate-900">
                Points clés à retenir
              </h2>
              <ul className="mt-3 space-y-2">
                {article.keyPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Quiz + progression */}
          <LearningArticleClient
            slug={article.slug}
            quiz={article.quiz}
            initialProgress={initialProgress}
            isAuthenticated={Boolean(user)}
          />

          {/* Navigation */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {prev ? (
              <Link
                href={`/apprentissage/${prev.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="max-w-[10rem] truncate">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/apprentissage/${next.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <span className="max-w-[10rem] truncate">{next.title}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                href="/badges"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Voir mes badges
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
