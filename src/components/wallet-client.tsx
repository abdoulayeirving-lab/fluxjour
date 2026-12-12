"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Check,
  CreditCard,
  Loader2,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { DashboardData } from "@/lib/portfolio";
import {
  cn,
  formatCurrency,
  formatDateTimeFR,
  PAYOUT_METHOD_LABELS,
} from "@/lib/format";
import { ClaimYieldModal, DepositModal } from "@/components/action-modals";
import { useToast } from "@/components/toast-provider";
import { PaymentMethodBrand } from "@/components/payment-method-brand";

interface WalletClientProps {
  initialData: DashboardData;
}

export function WalletClient({ initialData }: WalletClientProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [data, setData] = useState<DashboardData>(initialData);
  const [depositOpen, setDepositOpen] = useState(false);
  const [claimAllOpen, setClaimAllOpen] = useState(false);
  const [showCardNumber, setShowCardNumber] = useState(false);

  const cardSeed = `${data.user.id}-${data.user.email}`;
  const hashCardSeed = (seed: string) =>
    Array.from(seed).reduce(
      (hash, character) =>
        Math.imul(hash ^ character.charCodeAt(0), 2654435761) >>> 0,
      2166136261
    );
  const cardNumberHash = hashCardSeed(cardSeed);
  const cardDigits = Array.from({ length: 16 }, (_, index) => {
    const digitHash = hashCardSeed(`${cardSeed}-${index}`);
    return String(digitHash % 10);
  });
  cardDigits[0] = "4";
  const cardNumber = cardDigits.join("").replace(/(\d{4})(?=\d)/g, "$1 ");
  const maskedCardNumber = `••••  ••••  ••••  ${cardNumber.slice(-4)}`;
  const cardCvv = String(
    ((cardNumberHash % 700) + 100).toString()
  ).padStart(3, "0");

  // External withdrawal form state
  const [wAmount, setWAmount] = useState("");
  const [wMethod, setWMethod] = useState<
    "wave" | "mobile_money" | "sepa" | "card"
  >(
    initialData.user.defaultPayoutType === "wave" ||
      initialData.user.defaultPayoutType === "card" ||
      initialData.user.defaultPayoutType === "sepa"
      ? initialData.user.defaultPayoutType
      : "mobile_money"
  );
  const [wDestination, setWDestination] = useState(
    initialData.user.defaultPayoutValue === "Non renseigné"
      ? ""
      : initialData.user.defaultPayoutValue
  );
  const [wLoading, setWLoading] = useState(false);
  const [wError, setWError] = useState<string | null>(null);

  // Default payout settings state
  const [pType, setPType] = useState<
    "wave" | "mobile_money" | "sepa" | "card"
  >(
    initialData.user.defaultPayoutType === "wave" ||
      initialData.user.defaultPayoutType === "card" ||
      initialData.user.defaultPayoutType === "sepa"
      ? initialData.user.defaultPayoutType
      : "mobile_money"
  );
  const [pLabel, setPLabel] = useState(initialData.user.defaultPayoutLabel);
  const [pValue, setPValue] = useState(
    initialData.user.defaultPayoutValue === "Non renseigné"
      ? ""
      : initialData.user.defaultPayoutValue
  );
  const [pLoading, setPLoading] = useState(false);

  const refreshData = useCallback(async () => {
    const res = await fetch("/api/dashboard", { cache: "no-store" });
    if (res.ok) {
      const next: DashboardData = await res.json();
      setData(next);
      router.refresh();
    }
  }, [router]);

  const { user, summary, recentTransactions } = data;
  const maxWithdrawableCents = Math.min(
    summary.availableBalanceCents,
    summary.remainingDailyLimitCents
  );
  const limitUsedPct =
    summary.dailyWithdrawalLimitCents > 0
      ? Math.min(
          100,
          Math.round(
            (summary.withdrawnTodayCents / summary.dailyWithdrawalLimitCents) *
              100
          )
        )
      : 0;

  const recentWithdrawals = recentTransactions.filter(
    (t) => t.type === "withdrawal"
  );

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setWError(null);
    const amountFcfa = Math.round(
      Number(wAmount.replace(/\s+/g, "").replace(",", "."))
    );
    if (!Number.isFinite(amountFcfa) || amountFcfa < 500) {
      setWError("Le montant minimum de retrait est de 500 FCFA.");
      return;
    }
    if (amountFcfa * 100 > summary.availableBalanceCents) {
      setWError("Solde disponible insuffisant.");
      return;
    }
    if (wDestination.trim().length < 5) {
      setWError("Veuillez saisir une destination de retrait valide.");
      return;
    }

    setWLoading(true);
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountFcfa,
          methodType: wMethod,
          destination: wDestination.trim(),
          recipientName: user.fullName,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setWError(payload.error ?? "Impossible de traiter ce retrait.");
        return;
      }
      setWAmount("");
      notify(
        payload.message,
        "success",
        wMethod === "wave" ? "Simulation Wave Money" : "Retrait confirmé"
      );
      await refreshData();
    } catch {
      setWError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setWLoading(false);
    }
  }

  async function handleSavePayoutMethod(e: React.FormEvent) {
    e.preventDefault();
    setPLoading(true);
    try {
      const res = await fetch("/api/wallet/payout-method", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultPayoutType: pType,
          defaultPayoutLabel: pLabel.trim(),
          defaultPayoutValue: pValue.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        notify(payload.error ?? "Impossible d'enregistrer.", "error");
        return;
      }
      setWMethod(pType);
      setWDestination(pValue.trim());
      notify(payload.message, "success");
      await refreshData();
    } catch {
      notify("Erreur réseau lors de la sauvegarde.", "error");
    } finally {
      setPLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3.5 py-5 sm:px-6 md:space-y-6 md:py-8 lg:px-8">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
            Portefeuille &amp; Retraits
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:mt-1 sm:text-sm">
            Dépôts et retraits quotidiens sans frais en FCFA.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDepositOpen(true)}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-95 sm:h-auto sm:px-5 sm:py-2.5 sm:text-sm"
        >
          <ArrowDownLeft className="h-4 w-4" />
          <span>Déposer</span>
        </button>
      </div>

      {/* Virtual card */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,0.75fr)] lg:items-stretch">
        <div className="relative min-h-[220px] overflow-hidden rounded-[28px] bg-[#10263f] p-5 text-white shadow-[0_22px_55px_rgba(15,43,72,0.2)] sm:min-h-[250px] sm:p-7">
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10 bg-emerald-400/15 blur-[1px]" />
          <div className="absolute -bottom-28 left-1/3 h-56 w-56 rounded-full border border-white/10 bg-cyan-300/10" />
          <div className="relative flex h-full flex-col justify-between gap-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-emerald-200">
                  FLUXJOUR
                </p>
                <p className="mt-1 text-xs text-white/60">Carte virtuelle · Démo</p>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Active
              </div>
            </div>

            <div>
              <div className="mb-5 h-8 w-11 rounded-md border border-amber-100/30 bg-gradient-to-br from-amber-100/90 via-amber-300/75 to-amber-100/70 shadow-inner shadow-white/30">
                <div className="mt-3 h-px w-full bg-amber-900/20" />
                <div className="ml-5 mt-[-4px] h-px w-5 bg-amber-900/20" />
              </div>
              <p className="font-num text-lg tracking-[0.18em] text-white sm:text-2xl">
                {showCardNumber ? cardNumber : maskedCardNumber}
              </p>
              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.18em] text-white/45">Titulaire</p>
                  <p className="mt-1 text-xs font-semibold tracking-wide text-white/90">{user.fullName}</p>
                </div>
                <div className="flex gap-5 text-right">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.18em] text-white/45">Expire</p>
                    <p className="mt-1 font-num text-xs text-white/90">12/29</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.18em] text-white/45">CVV</p>
                    <p className="mt-1 font-num text-xs text-white/90">{showCardNumber ? cardCvv : "•••"}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <CreditCard className="h-5 w-5" />
              </div>
              <ShieldCheck className="h-5 w-5 text-slate-300" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">Votre carte bancaire virtuelle</h2>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
              Carte personnelle liée à votre portefeuille FluxJour.
            </p>
            <div className="mt-5 rounded-2xl bg-slate-50 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Solde disponible
              </p>
              <p className="mt-1 font-num text-xl font-bold text-slate-900">
                {formatCurrency(summary.availableBalanceCents)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCardNumber((value) => !value)}
            className="mt-6 inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            {showCardNumber ? "Masquer les informations" : "Afficher les informations"}
          </button>
        </div>
      </section>

      {/* Balance overview cards */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
        <div className="rounded-3xl bg-slate-900 p-5 text-white shadow-md shadow-slate-900/10 md:rounded-2xl md:border md:border-slate-200 md:bg-white md:p-6 md:text-slate-900 md:shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:text-slate-500">
              Solde disponible
            </span>
            <Wallet className="h-4 w-4 text-emerald-400 md:text-slate-400" />
          </div>
          <p className="mt-2.5 font-num text-2xl font-extrabold tracking-tight sm:text-3xl">
            {formatCurrency(summary.availableBalanceCents)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400 md:text-slate-500">
            Immédiatement disponible pour retrait ou achat de pack.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Gains prêts à réclamer
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-num text-2xl font-extrabold tracking-tight text-emerald-700 sm:text-3xl">
            +{formatCurrency(summary.claimableNowCents)}
          </p>
          <div className="mt-3">
            {summary.claimableNowCents > 0 ? (
              <button
                type="button"
                onClick={() => setClaimAllOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Encaisser {summary.claimableCount} plan
                {summary.claimableCount > 1 ? "s" : ""} →
              </button>
            ) : (
              <p className="text-xs text-emerald-800/75">
                Tous vos gains éligibles ont déjà été collectés.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Plafond quotidien (24h)
            </span>
            <span className="font-num text-xs font-semibold text-slate-600">
              {limitUsedPct} % utilisé
            </span>
          </div>
          <p className="mt-3 font-num text-2xl font-bold tracking-tight text-slate-900">
            {formatCurrency(summary.withdrawnTodayCents)}
            <span className="ml-1.5 text-sm font-medium text-slate-400">
              / {formatCurrency(summary.dailyWithdrawalLimitCents, true)}
            </span>
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${limitUsedPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Restant aujourd&apos;hui :{" "}
            <span className="font-num font-semibold text-slate-800">
              {formatCurrency(summary.remainingDailyLimitCents)}
            </span>
          </p>
        </div>
      </div>

      {/* Main Split: Withdraw Form + Payout Method Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6 lg:col-span-7">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Effectuer un retrait externe
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Transférez tout ou partie de votre solde disponible vers votre
            compte bancaire, carte ou Mobile Money.
          </p>

          <form onSubmit={handleWithdraw} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="wallet-withdraw-amount"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Montant à retirer (FCFA)
              </label>
              <div className="relative mt-2">
                <input
                  id="wallet-withdraw-amount"
                  type="number"
                  inputMode="numeric"
                  min={500}
                  step="100"
                  value={wAmount}
                  onChange={(e) => setWAmount(e.target.value)}
                  placeholder="10000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3.5 pl-4 pr-20 font-num text-2xl font-bold text-slate-900 outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15"
                  required
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-num text-sm font-semibold text-slate-400">
                  FCFA
                </span>
              </div>
              {maxWithdrawableCents >= 50_000 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[1_000, 5_000, 20_000, 50_000, 200_000, 500_000].map((val) => {
                    if (val * 100 > maxWithdrawableCents) return null;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setWAmount(String(val))}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-num text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {formatCurrency(val * 100, true)}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      setWAmount(String(Math.floor(maxWithdrawableCents / 100)))
                    }
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    Tout retirer ({formatCurrency(maxWithdrawableCents, true)})
                  </button>
                </div>
              )}
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Mode de réception
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                {[
                  { id: "wave" as const, label: "Wave Money (Démo)", brand: "wave" as const },
                  { id: "mobile_money" as const, label: "Mobile Money", brand: "mobile_money" as const },
                  { id: "sepa" as const, label: "Virement bancaire" },
                  { id: "card" as const, label: "Carte bancaire", brand: "card" as const },
                ].map((opt) => {
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setWMethod(opt.id)}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-semibold text-center transition-colors",
                        wMethod === opt.id
                          ? "border-emerald-600 bg-emerald-50/70 text-emerald-800"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      {"brand" in opt && opt.brand ? (
                        <PaymentMethodBrand
                          method={opt.brand}
                          size="compact"
                          className="shrink-0"
                        />
                      ) : (
                        <Building2 className="h-4 w-4 shrink-0" />
                      )}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Démo : aucun paiement ni transfert réel n&apos;est effectué.
              </p>
            </div>

            <div>
              <label
                htmlFor="wallet-withdraw-dest"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                {PAYOUT_METHOD_LABELS[wMethod]}
              </label>
              <input
                id="wallet-withdraw-dest"
                type={
                  wMethod === "wave" || wMethod === "mobile_money"
                    ? "tel"
                    : "text"
                }
                inputMode={
                  wMethod === "wave" || wMethod === "mobile_money"
                    ? "tel"
                    : wMethod === "card"
                      ? "numeric"
                      : "text"
                }
                value={wDestination}
                onChange={(e) => setWDestination(e.target.value)}
                placeholder={
                  wMethod === "wave" || wMethod === "mobile_money"
                    ? "+225 07 08 09 10 48"
                    : wMethod === "card"
                      ? "4532 •••• •••• 8842"
                      : "CI93 CI00 8011 1234 5678 9012"
                }
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-num text-base text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 sm:text-sm"
                required
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <div className="flex items-center gap-2 text-slate-600">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Frais de transfert &amp; délai</span>
              </div>
              <span className="font-num font-semibold text-emerald-700">
                0 FCFA • Instantané
              </span>
            </div>

            {wError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {wError}
              </p>
            )}

            <button
              type="submit"
              disabled={wLoading || maxWithdrawableCents < 50_000}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
            >
              {wLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUpRight className="h-4 w-4" />
              )}
              Confirmer le retrait
            </button>
          </form>
        </section>

        <div className="space-y-6 lg:col-span-5">
          {/* Default payout destination */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Compte de retrait par défaut
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Utilisé automatiquement lors de vos retraits quotidiens directs en
              1 clic depuis le tableau de bord. Mode Démo : aucun transfert réel
              n&apos;est effectué.
            </p>

            <form onSubmit={handleSavePayoutMethod} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Type de compte
                </label>
                <select
                  value={pType}
                  onChange={(e) =>
                    setPType(
                      e.target.value as
                        | "wave"
                        | "sepa"
                        | "card"
                        | "mobile_money"
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900 outline-none focus:border-emerald-600 sm:py-2.5 sm:text-sm"
                >
                  <option value="wave">Wave Money (Démo)</option>
                  <option value="mobile_money">
                    Mobile Money (Orange / MTN / Moov)
                  </option>
                  <option value="sepa">Virement bancaire (RIB / IBAN)</option>
                  <option value="card">Carte bancaire</option>
                </select>
                <div className="mt-2 flex min-h-5 items-center gap-2 text-xs text-slate-500">
                  {pType === "sepa" ? (
                    <Building2 className="h-4 w-4 text-slate-400" />
                  ) : (
                    <PaymentMethodBrand
                      method={pType}
                      size="compact"
                    />
                  )}
                  <span>
                    {pType === "wave"
                      ? "Wave Money"
                      : pType === "mobile_money"
                        ? "Orange Money · MTN MoMo · Moov Money"
                        : pType === "card"
                          ? "Visa · Mastercard"
                          : "Compte bancaire"}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Libellé du compte
                </label>
                <input
                  type="text"
                  value={pLabel}
                  onChange={(e) => setPLabel(e.target.value)}
                  placeholder="ex: Wave Principal"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-base text-slate-900 outline-none focus:border-emerald-600 sm:py-2.5 sm:text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Numéro / RIB / IBAN
                </label>
                <input
                  type={
                    pType === "wave" || pType === "mobile_money"
                      ? "tel"
                      : "text"
                  }
                  inputMode={
                    pType === "wave" || pType === "mobile_money" ? "tel" : "text"
                  }
                  value={pValue}
                  onChange={(e) => setPValue(e.target.value)}
                  placeholder="+225 07 08 09 10 48"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 font-num text-base text-slate-900 outline-none focus:border-emerald-600 sm:py-2.5 sm:text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={pLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-60"
              >
                {pLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 text-emerald-600" />
                )}
                Enregistrer ce compte
              </button>
            </form>
          </section>

          {/* Recent external withdrawals */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Derniers retraits
              </h2>
              <Link
                href="/history?type=withdrawal"
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Voir tout →
              </Link>
            </div>
            {recentWithdrawals.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                Aucun retrait externe effectué récemment.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {recentWithdrawals.slice(0, 4).map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">
                        {w.methodLabel}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDateTimeFR(w.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 font-num font-semibold text-slate-900">
                      -{formatCurrency(w.amountCents)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <DepositModal
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        onSuccess={refreshData}
      />

      <ClaimYieldModal
        open={claimAllOpen}
        onClose={() => setClaimAllOpen(false)}
        investment={null}
        totalAllCents={summary.claimableNowCents}
        totalAllCount={summary.claimableCount}
        defaultDestination={`${
          user.defaultPayoutType === "wave"
            ? "Wave Money (Démo)"
            : user.defaultPayoutType === "mobile_money"
              ? "Mobile Money"
              : user.defaultPayoutType === "card"
                ? "Carte"
                : "Banque"
        } • ${user.defaultPayoutValue}`}
        onSuccess={refreshData}
      />
    </div>
  );
}
