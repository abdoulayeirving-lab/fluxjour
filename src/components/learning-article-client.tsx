"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CircleDashed,
  BookOpen,
  Loader2,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { LearningQuizQuestion } from "@/lib/learning";
import type { SerializedBadge } from "@/lib/badges";

interface InitialProgress {
  readAt: string | null;
  quizScore: number;
  quizTotal: number;
  quizPassed: boolean;
}

interface QuizResult {
  score: number;
  total: number;
  passed: boolean;
  corrections: Array<{
    questionIndex: number;
    givenIndex: number;
    correctIndex: number;
    correct: boolean;
    explanation: string;
  }>;
  newlyEarned?: SerializedBadge[];
}

export function LearningArticleClient({
  slug,
  quiz,
  initialProgress,
  isAuthenticated,
}: {
  slug: string;
  quiz: LearningQuizQuestion[];
  initialProgress: InitialProgress | null;
  isAuthenticated: boolean;
}) {
  const { notify } = useToast();

  const [read, setRead] = useState(Boolean(initialProgress?.readAt));
  const [quizPassed, setQuizPassed] = useState(Boolean(initialProgress?.quizPassed));
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [markingRead, setMarkingRead] = useState(false);

  async function postProgress(body: Record<string, unknown>) {
    const res = await fetch("/api/learning/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error ?? "Erreur");
    return payload;
  }

  function announceNewlyEarned(newlyEarned: SerializedBadge[] | undefined) {
    for (const badge of newlyEarned ?? []) {
      notify(`Nouveau badge : ${badge.name}`, "success", "Badge débloqué");
    }
  }

  async function markRead() {
    if (!isAuthenticated || read || markingRead) return;
    setMarkingRead(true);
    try {
      const payload = await postProgress({ slug, action: "read" });
      setRead(true);
      announceNewlyEarned(payload.newlyEarned);
    } catch {
      /* silencieux */
    } finally {
      setMarkingRead(false);
    }
  }

  // Marquer l'article comme lu dès l'ouverture (si connecté)
  useEffect(() => {
    if (!isAuthenticated || read) return;
    const timer = setTimeout(() => void markRead(), 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmitQuiz() {
    if (!isAuthenticated || submitting || quiz.length === 0) return;
    setSubmitting(true);
    try {
      const answers = quiz.map((_, i) => selected[i] ?? -1);
      const payload = await postProgress({ slug, action: "quiz", answers });
      const resultPayload = payload as QuizResult;
      setResult(resultPayload);
      setRead(true);
      if (resultPayload.passed) {
        setQuizPassed(true);
        notify(
          `${resultPayload.score}/${resultPayload.total} bonnes réponses. Quiz réussi !`,
          "success",
          "Bravo"
        );
      } else {
        notify(
          `${resultPayload.score}/${resultPayload.total} bonnes réponses. Réessayez !`,
          "info",
          "Presque"
        );
      }
      announceNewlyEarned(resultPayload.newlyEarned);
    } catch {
      notify("Impossible d'enregistrer votre quiz.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  function retryQuiz() {
    setSelected({});
    setResult(null);
  }

  const allAnswered = quiz.every((_, i) => selected[i] !== undefined);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          {quiz.length > 0 ? (
            <Target className="h-4 w-4" />
          ) : (
            <BookOpen className="h-4 w-4" />
          )}
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-slate-900">
            {quiz.length > 0 ? "Quiz de compréhension" : "Progression de lecture"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
            {quiz.length > 0
              ? `${quiz.length} question${quiz.length > 1 ? "s" : ""} • 70 % de bonnes réponses pour réussir`
              : "Cette leçon est enregistrée dans votre parcours à la lecture."}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {read && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              Lu
            </span>
          )}
          {quizPassed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
              <Sparkles className="h-3 w-3" />
              Quiz réussi
            </span>
          )}
        </div>
      </div>

      {!isAuthenticated && (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
          <p className="text-xs text-slate-500">
            Lisez librement ! Connectez-vous pour suivre votre progression et
            débloquer des badges
            {quiz.length > 0 ? ", ou répondre au quiz." : "."}
          </p>
          <Link
            href="/login"
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Connectez-vous
          </Link>
        </div>
      )}

      {isAuthenticated && quiz.length > 0 && (
        <>
          <div className="mt-5 space-y-5">
            {quiz.map((question, qi) => {
              const correction = result?.corrections[qi];
              const chosen = selected[qi];
              return (
                <fieldset key={qi} className="space-y-2" disabled={submitting}>
                  <legend className="text-sm font-semibold text-slate-900">
                    <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-600">
                      {qi + 1}
                    </span>
                    {question.question}
                  </legend>
                  <div className="space-y-1.5 pl-1">
                    {question.options.map((option, oi) => {
                      const isChosen = chosen === oi;
                      const isCorrectOption = correction?.correctIndex === oi;
                      const showCorrect = Boolean(correction) && isCorrectOption;
                      const showWrong =
                        Boolean(correction) && isChosen && !correction?.correct;
                      return (
                        <label
                          key={oi}
                          className={cn(
                            "flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-colors",
                            showCorrect
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : showWrong
                                ? "border-red-300 bg-red-50 text-red-900"
                                : isChosen
                                  ? "border-emerald-400 bg-emerald-50/50 text-slate-900"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          )}
                        >
                          <input
                            type="radio"
                            name={`quiz-${slug}-${qi}`}
                            value={oi}
                            checked={isChosen}
                            onChange={() =>
                              setSelected((prev) => ({ ...prev, [qi]: oi }))
                            }
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-emerald-600"
                          />
                          <span className="flex-1 leading-relaxed">{option}</span>
                          {showCorrect && (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          )}
                          {showWrong && (
                            <XCircle className="h-3.5 w-3.5 shrink-0 text-red-500" />
                          )}
                        </label>
                      );
                    })}
                  </div>
                  {correction && !correction.correct && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                      {correction.explanation}
                    </p>
                  )}
                  {correction && correction.correct && (
                    <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[11px] leading-relaxed text-emerald-800">
                      {correction.explanation}
                    </p>
                  )}
                </fieldset>
              );
            })}
          </div>

          {result && (
            <div
              className={cn(
                "mt-5 rounded-xl border px-4 py-3 text-sm",
                result.passed
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              )}
            >
              <p className="font-bold">
                Score : {result.score} / {result.total}
                {result.passed ? " • Quiz réussi !" : " • Réessayez"}
              </p>
              {result.newlyEarned && result.newlyEarned.length > 0 && (
                <p className="mt-1 text-xs">
                  Badge{result.newlyEarned.length > 1 ? "s" : ""} débloqué
                  {result.newlyEarned.length > 1 ? "s" : ""} :{" "}
                  {result.newlyEarned.map((b) => b.name).join(", ")}
                </p>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSubmitQuiz()}
              disabled={submitting || !allAnswered}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Target className="h-3.5 w-3.5" />
              )}
              {result ? "Revalider mes réponses" : "Valider mes réponses"}
            </button>
            {result && (
              <button
                type="button"
                onClick={retryQuiz}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <CircleDashed className="h-3.5 w-3.5" />
                Recommencer
              </button>
            )}
            {!allAnswered && !result && (
              <span className="text-[11px] text-slate-400">
                Répondez à toutes les questions pour valider.
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
