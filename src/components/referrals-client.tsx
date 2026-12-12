"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, Gift, Users, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/format";

function subscribeToBrowserOrigin() {
  return () => {};
}

function getBrowserOrigin() {
  return window.location.origin;
}

function getServerOrigin() {
  return "";
}

interface ReferralsClientProps {
  referralCode: string;
  invitedCount: number;
  rewardedCount: number;
  pendingCount: number;
  bonusTotalCents: number;
}

export function ReferralsClient({
  referralCode,
  invitedCount,
  rewardedCount,
  pendingCount,
  bonusTotalCents,
}: ReferralsClientProps) {
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [codeCopyError, setCodeCopyError] = useState("");
  const origin = useSyncExternalStore(
    subscribeToBrowserOrigin,
    getBrowserOrigin,
    getServerOrigin
  );
  const referralPath = `/register?ref=${encodeURIComponent(referralCode)}`;
  const message = `Rejoins FluxJour avec mon lien. Nous recevrons chacun 1 500 FCFA dès la création de ton compte avec ce code.`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${message} ${origin}${referralPath}`
  )}`;

  async function copyReferralCode() {
    try {
      await navigator.clipboard.writeText(referralCode);
      setCodeCopied(true);
      setCodeCopyError("");
    } catch {
      setCodeCopied(false);
      setCodeCopyError("La copie a échoué. Sélectionnez le code pour le copier.");
    }
  }

  async function copyReferralLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${referralPath}`
      );
      setCopied(true);
      setCopyError("");
    } catch {
      setCopied(false);
      setCopyError("La copie a échoué. Sélectionnez le lien pour le copier.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3.5 py-5 sm:px-6 md:space-y-6 md:py-8 lg:px-8">
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Users className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Invitez un proche, gagnez ensemble
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Partagez votre lien. Dès qu&apos;un proche crée son compte avec
              votre code, vous recevez chacun 1 500 FCFA dans votre portefeuille.
            </p>
          </div>

          <div className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 lg:w-[360px]">
            <label
              htmlFor="referral-code"
              className="text-xs font-semibold text-slate-600"
            >
              Votre code de parrainage
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="referral-code"
                type="text"
                readOnly
                value={referralCode}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-base font-bold tracking-[0.18em] text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
              <button
                type="button"
                onClick={copyReferralCode}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                {codeCopied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {codeCopied ? "Code copié" : "Copier"}
              </button>
            </div>
            {codeCopyError && (
              <p role="status" className="mt-2 text-xs text-red-700">
                {codeCopyError}
              </p>
            )}

            <label
              htmlFor="referral-link"
              className="mt-4 block text-xs font-semibold text-slate-600"
            >
              Votre lien de parrainage
            </label>
            <input
              id="referral-link"
              type="text"
              readOnly
              value={`${origin}${referralPath}`}
              onFocus={(event) => event.currentTarget.select()}
              className="mt-2 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={copyReferralLink}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                {copied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? "Lien copié" : "Copier le lien"}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                Partager
              </a>
            </div>
            {copyError && (
              <p role="status" className="mt-2 text-xs text-red-700">
                {copyError}
              </p>
            )}
          </div>
        </div>
      </section>

      <section
        aria-label="Résumé de vos parrainages"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <StatCard
          icon={<Users className="h-4 w-4" />}
          label="Invités"
          value={invitedCount.toString()}
        />
        <StatCard
          icon={<Check className="h-4 w-4" />}
          label="Primes versées"
          value={rewardedCount.toString()}
          accent
        />
        <StatCard
          icon={<Gift className="h-4 w-4" />}
          label="En attente"
          value={pendingCount.toString()}
        />
        <StatCard
          icon={<Wallet className="h-4 w-4" />}
          label="Primes reçues"
          value={formatCurrency(bonusTotalCents)}
          accent
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900">Comment ça marche</h2>
        <ol className="mt-4 grid gap-4 text-sm text-slate-600 sm:grid-cols-3">
          <li>
            <span className="font-semibold text-slate-900">Partagez</span>
            <p className="mt-1 leading-relaxed">
              Envoyez votre lien à un proche qui n’a pas encore de compte.
            </p>
          </li>
          <li>
            <span className="font-semibold text-slate-900">Il s&apos;inscrit</span>
            <p className="mt-1 leading-relaxed">
              Votre code est associé à son compte lors de la création.
            </p>
          </li>
          <li>
            <span className="font-semibold text-slate-900">Vous recevez</span>
            <p className="mt-1 leading-relaxed">
              Dès que son compte est créé, 1 500 FCFA sont crédités à chacun,
              une seule fois.
            </p>
          </li>
        </ol>
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
          accent ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
        }`}
      >
        {icon}
      </div>
      <p className="mt-3 text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 truncate text-base font-bold text-slate-900 sm:text-lg">
        {value}
      </p>
    </div>
  );
}
