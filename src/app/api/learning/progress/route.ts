import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { learningProgress } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getLearningArticle } from "@/lib/learning";
import { safeEvaluateBadges } from "@/lib/badges";

export const dynamic = "force-dynamic";

const QUIZ_PASS_THRESHOLD = 0.7;

const readSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  action: z.literal("read"),
});

const quizSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  action: z.literal("quiz"),
  answers: z.array(z.number().int().min(0)).max(50),
});

const bodySchema = z.union([readSchema, quizSchema]);

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const rows = await db
      .select()
      .from(learningProgress)
      .where(eq(learningProgress.userId, user.id));

    return NextResponse.json({
      progress: rows.map((r) => ({
        articleId: r.articleId,
        readAt: r.readAt ? new Date(r.readAt).toISOString() : null,
        quizScore: r.quizScore,
        quizTotal: r.quizTotal,
        quizPassed: r.quizPassed,
        completedAt: r.completedAt ? new Date(r.completedAt).toISOString() : null,
      })),
    });
  } catch (error) {
    console.error("Learning progress GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger votre progression." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
    }

    const parsed = bodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Paramètres invalides." },
        { status: 400 }
      );
    }

    const { slug } = parsed.data;
    const article = getLearningArticle(slug);
    if (!article) {
      return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
    }

    const now = new Date();
    const articleId = article.slug;

    if (parsed.data.action === "read") {
      await db
        .insert(learningProgress)
        .values({
          userId: user.id,
          articleId,
          readAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [learningProgress.userId, learningProgress.articleId],
          set: {
            readAt: sql`COALESCE(${learningProgress.readAt}, ${now})`,
            updatedAt: now,
          },
        });

      const newlyEarned = await safeEvaluateBadges(user.id);
      return NextResponse.json({ ok: true, newlyEarned });
    }

    // action === "quiz"
    const quiz = article.quiz;
    const answers = parsed.data.answers;
    const total = quiz.length;
    let score = 0;
    const corrections = quiz.map((q, i) => {
      const given = answers[i] ?? -1;
      const correct = given === q.correctIndex;
      if (correct) score += 1;
      return {
        questionIndex: i,
        givenIndex: given,
        correctIndex: q.correctIndex,
        correct,
        explanation: q.explanation,
      };
    });
    const passed = total > 0 ? score / total >= QUIZ_PASS_THRESHOLD : true;

    // Conserve la meilleure tentative :
    // quizPassed ne repasse jamais à false, le score garde le maximum.
    const setOnConflict: Record<string, unknown> = {
      readAt: sql`COALESCE(${learningProgress.readAt}, ${now})`,
      quizScore: sql`GREATEST(${learningProgress.quizScore}, ${score})`,
      quizTotal: total,
      quizPassed: sql`${learningProgress.quizPassed} OR ${passed}`,
      updatedAt: now,
      ...(passed
        ? { completedAt: sql`COALESCE(${learningProgress.completedAt}, ${now})` }
        : {}),
    };

    await db
      .insert(learningProgress)
      .values({
        userId: user.id,
        articleId,
        readAt: now,
        quizScore: score,
        quizTotal: total,
        quizPassed: passed,
        completedAt: passed ? now : null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [learningProgress.userId, learningProgress.articleId],
        set: setOnConflict,
      });

    const newlyEarned = await safeEvaluateBadges(user.id);

    return NextResponse.json({
      score,
      total,
      passed,
      corrections,
      newlyEarned,
    });
  } catch (error) {
    console.error("Learning progress POST error:", error);
    return NextResponse.json(
      { error: "Impossible d'enregistrer votre progression." },
      { status: 500 }
    );
  }
}
