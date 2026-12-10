"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { FluxJourLogo } from "@/components/logo";
import { useToast } from "@/components/toast-provider";
import { formatCurrency } from "@/lib/format";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { notify } = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState(
    searchParams.get("ref") ?? ""
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const investPlan = searchParams.get("investPlan");
  const qty = searchParams.get("qty");
  const authError = searchParams.get("error");
  const googleError =
    authError === "referral_invalid"
      ? "Le code de parrainage est invalide ou n'est plus disponible."
      : authError === "account_suspended"
      ? "Ce compte FluxJour est suspendu. Contactez l’assistance."
      : authError === "google_config"
      ? "La connexion Google n'est pas encore configurée par l'administrateur."
      : authError === "admin_required"
        ? "Cette page est réservée aux administrateurs. Connectez-vous avec un compte administrateur."
        : authError?.startsWith("google_")
          ? "La connexion Google n'a pas pu aboutir. Veuillez réessayer."
          : null;
  const nextPath = investPlan
    ? `/dashboard?investPlan=${encodeURIComponent(investPlan)}${qty ? `&qty=${encodeURIComponent(qty)}` : ""}`
    : "/dashboard";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : {
              fullName,
              email,
              password,
              ...(referralCode.trim()
                ? { referralCode: referralCode.trim() }
                : {}),
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue.");
        return;
      }

      notify(
        mode === "login"
          ? "Content de vous revoir sur FluxJour."
          : data.referralBonusGranted
            ? `Compte créé. Votre prime de ${formatCurrency(data.referralRewardCents)} et celle de votre parrain ont été créditées.`
          : "Votre compte FluxJour est prêt ! Alimentez votre portefeuille pour investir.",
        "success"
      );
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center px-4 pb-24 pt-6 sm:px-6 md:min-h-[calc(100dvh-4rem)] md:py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex">
            <FluxJourLogo size="lg" />
          </Link>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
            {mode === "login"
              ? "Connexion à votre espace"
              : "Créez votre compte investisseur"}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === "login"
              ? "Suivez vos investissements et retirez vos gains du jour."
              : "Activez votre premier pack dès 3 000 FCFA (TikTok)."}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-900/5 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Nom complet
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="ex: Marc Dubois"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-base text-slate-900 outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15 sm:py-2.5 sm:text-sm"
                  required
                />
              </div>
            )}

            {mode === "register" && (
              <div>
                <label
                  htmlFor="auth-referral-code"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Code de parrainage (facultatif)
                </label>
                <input
                  id="auth-referral-code"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="Ex. K7M4D9Q2"
                  maxLength={8}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-base text-slate-900 outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15 sm:py-2.5 sm:text-sm"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Adresse e-mail
              </label>
              <input
                id="auth-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.fr"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-base text-slate-900 outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15 sm:py-2.5 sm:text-sm"
                required
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Mot de passe
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register" ? "8 caractères minimum" : "Votre mot de passe"
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-base text-slate-900 outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15 sm:py-2.5 sm:text-sm"
                required
              />
            </div>

            {(error || googleError) && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error || googleError}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {mode === "login" ? "Se connecter" : "Créer mon compte"}
              </span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">ou</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <a
            href={`/api/auth/google?next=${encodeURIComponent(nextPath)}${
              mode === "register" && referralCode.trim()
                ? `&ref=${encodeURIComponent(referralCode.trim())}`
                : ""
            }`}
            className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M21.35 12.27c0-.72-.06-1.42-.18-2.09H12v3.96h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.26Z" />
              <path fill="#34A853" d="M12 21.6c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.7-1.72-5.47-4.03H3.29v2.53A9.74 9.74 0 0 0 12 21.6Z" />
              <path fill="#FBBC05" d="M6.53 13.68a5.86 5.86 0 0 1 0-3.36V7.79H3.29a9.72 9.72 0 0 0 0 8.42l3.24-2.53Z" />
              <path fill="#EA4335" d="M12 6.29c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.84 3.38 14.63 2.4 12 2.4a9.74 9.74 0 0 0-8.71 5.39l3.24 2.53C7.3 8.01 9.46 6.29 12 6.29Z" />
            </svg>
            {mode === "login" ? "Continuer avec Google" : "Créer un compte avec Google"}
          </a>
        </div>

        <p className="text-center text-sm text-slate-600">
          {mode === "login" ? (
            <>
              Pas encore de compte ?{" "}
              <Link
                href="/register"
                className="font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Créer un compte
              </Link>
            </>
          ) : (
            <>
              Déjà inscrit ?{" "}
              <Link
                href="/login"
                className="font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Se connecter
              </Link>
            </>
          )}
        </p>

        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Sessions sécurisées HttpOnly • Données chiffrées</span>
        </div>
      </div>
    </div>
  );
}
