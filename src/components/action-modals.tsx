"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Check,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  Wallet,
  X,
} from "lucide-react";
import {
  cn,
  formatCurrency,
  formatFcfaNumber,
  formatRateBps,
} from "@/lib/format";
import { computePlanProjection, type EnrichedInvestment } from "@/lib/yield";
import type { SerializedPlan } from "@/lib/portfolio";
import { useToast } from "@/components/toast-provider";
import { getPlatformMeta, PlatformBadge } from "@/components/platform-badge";
import { PaymentMethodBrand } from "@/components/payment-method-brand";

function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "animate-sheet-up relative max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-b-0 border-slate-200 bg-white px-4 pb-6 pt-3 shadow-2xl shadow-slate-900/20 pb-safe sm:rounded-2xl sm:border-b sm:p-6",
          wide ? "sm:max-w-xl" : "sm:max-w-lg"
        )}
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 sm:pb-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700 sm:rounded-lg sm:bg-transparent"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
        <div className="mt-4 sm:mt-5">{children}</div>
      </div>
    </div>
  );
}

const DEPOSIT_PRESETS = [
  3_000,
  5_000,
  10_000,
  20_000,
  50_000,
  100_000,
  200_000,
  500_000,
  1_000_000,
  2_000_000,
];

export function DepositModal(props: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}) {
  if (!props.open) return null;
  return <DepositModalContent {...props} />;
}

function DepositModalContent({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}) {
  const { notify } = useToast();
  const [amount, setAmount] = useState("50000");
  const [method, setMethod] = useState<
    "wave" | "mobile_money" | "sepa" | "card"
  >("mobile_money");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const num = Math.round(Number(amount.replace(/\s+/g, "").replace(",", ".")));
    if (!Number.isFinite(num) || num < 1_000) {
      setError("Veuillez saisir un montant d'au moins 1 000 FCFA.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountFcfa: num, method }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible de créditer votre compte.");
        return;
      }
      notify(
        data.message,
        "success",
        method === "wave" ? "Simulation Wave Money" : "Dépôt confirmé"
      );
      await onSuccess();
      onClose();
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Déposer des fonds"
      subtitle="Crédit instantané simulé sur votre portefeuille disponible en FCFA."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Montant à déposer (FCFA)
          </label>
          <div className="relative mt-2">
            <input
              type="number"
              inputMode="numeric"
              min={1000}
              max={50000000}
              step="500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-4 pr-16 font-num text-xl font-semibold text-slate-900 outline-none transition-colors focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15"
              placeholder="50000"
              required
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-num text-sm font-semibold text-slate-400">
              FCFA
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {DEPOSIT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 font-num text-xs font-semibold transition-colors",
                  Number(amount) === preset
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                {preset >= 1_000_000
                  ? `${preset / 1_000_000} M F`
                  : `${formatFcfaNumber(preset)} F`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Méthode de paiement
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: "wave" as const, label: "Wave Money (Démo)", brand: "wave" as const },
              { id: "mobile_money" as const, label: "Mobile Money", brand: "mobile_money" as const },
              { id: "sepa" as const, label: "Virement" },
              { id: "card" as const, label: "Carte bancaire", brand: "card" as const },
            ].map((item) => {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMethod(item.id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition-colors",
                    method === item.id
                      ? "border-emerald-600 bg-emerald-50/70 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {"brand" in item && item.brand ? (
                    <PaymentMethodBrand method={item.brand} size="compact" />
                  ) : (
                    <Building2 className="h-4 w-4" />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-600">Frais de dépôt</span>
          <span className="font-num font-semibold text-emerald-600">
            0 FCFA (Gratuit)
          </span>
        </div>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowDownLeft className="h-4 w-4" />
            )}
            Créditer instantanément
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface InvestModalProps {
  open: boolean;
  onClose: () => void;
  plans: SerializedPlan[];
  initialPlanId?: string;
  initialQuantity?: number;
  availableBalanceCents: number;
  onOpenDeposit?: () => void;
  onSuccess: () => Promise<void> | void;
}

export function InvestModal(props: InvestModalProps) {
  if (!props.open) return null;
  return (
    <InvestModalContent
      key={`${props.initialPlanId ?? "default"}-${props.initialQuantity ?? 1}`}
      {...props}
    />
  );
}

function InvestModalContent({
  open,
  onClose,
  plans,
  initialPlanId,
  initialQuantity = 1,
  availableBalanceCents,
  onOpenDeposit,
  onSuccess,
}: InvestModalProps) {
  const { notify } = useToast();
  const featured = plans.find((p) => p.isFeatured) ?? plans[0];
  const initialPlan =
    plans.find((p) => p.id === initialPlanId || p.slug === initialPlanId) ??
    featured;

  const [selectedPlanId, setSelectedPlanId] = useState(initialPlan?.id ?? "");
  const [quantity, setQuantity] = useState(() =>
    Math.min(10, Math.max(1, Math.round(initialQuantity) || 1))
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plan = plans.find((p) => p.id === selectedPlanId) ?? featured;
  const unitCents = plan ? plan.minAmountCents : 0;
  const amountCents = unitCents * quantity;
  const insufficient = amountCents > availableBalanceCents;
  const projection = plan
    ? computePlanProjection(amountCents, plan.dailyRateBps, plan.durationDays)
    : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!plan) return;
    setError(null);

    if (insufficient) {
      setError("Solde disponible insuffisant. Déposez d'abord des fonds en FCFA.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/investments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible de créer l'investissement.");
        return;
      }
      notify(data.message, "success", "Pack activé");
      await onSuccess();
      onClose();
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      wide
      title="Choisir un pack d'investissement"
      subtitle="10 packs fixes de 3 000 FCFA à 2 000 000 FCFA."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold uppercase tracking-wider text-slate-500">
              Plateforme ({plans.length} packs)
            </span>
            <span className="text-slate-500">
              Disponible :{" "}
              <strong className="font-num text-slate-900">
                {formatCurrency(availableBalanceCents)}
              </strong>
            </span>
          </div>
          <div className="mt-2 grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {plans.map((p) => {
              const active = p.id === plan?.id;
              const isVip = p.sortOrder >= 8;
              const pMeta = getPlatformMeta(p.slug, p.name);
              const dailyCents = Math.round((p.minAmountCents * p.dailyRateBps) / 1_000_000) * 100;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlanId(p.id)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all",
                    active
                      ? "border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600"
                      : isVip
                        ? "border-slate-300/90 bg-slate-50/60 hover:border-slate-400"
                        : "border-slate-200 bg-white hover:border-slate-300"
                  )}
                >
                  <PlatformBadge slug={p.slug} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-sm font-bold text-slate-900">
                        <span className="font-num text-xs font-semibold text-slate-400">
                          {pMeta.code}
                        </span>{" "}
                        {p.name}
                      </span>
                      <span className="shrink-0 font-num text-xs font-bold text-slate-900">
                        {formatCurrency(p.minAmountCents, true)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px]">
                      <span className="truncate font-num font-semibold text-emerald-700">
                        +{formatCurrency(dailyCents)}/j
                      </span>
                      <span className="shrink-0 text-slate-400">
                        {p.durationDays} j
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {plan && (
          <>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Quantité ({formatCurrency(unitCents)} / pack)
                  </p>
                  <p className="mt-0.5 font-num text-lg font-extrabold text-slate-900">
                    {formatCurrency(amountCents)}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Retirer un pack"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[44px] text-center font-num text-sm font-bold text-slate-900">
                    {quantity}×
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    disabled={quantity >= 10}
                    aria-label="Ajouter un pack"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {[1, 2, 3, 5, 10].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuantity(q)}
                    className={cn(
                      "rounded-md border px-2.5 py-1 font-num text-xs font-semibold transition-colors",
                      quantity === q
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {q}×
                  </button>
                ))}
                {insufficient && onOpenDeposit && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDeposit();
                    }}
                    className="ml-auto text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
                  >
                    + Alimenter mon solde
                  </button>
                )}
              </div>
            </div>

            {projection && (
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Gain quotidien retirable</span>
                  <span className="font-num font-bold text-emerald-600">
                    +{formatCurrency(projection.dailyPayoutCents)} / j
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Cumul sur 7 jours</span>
                  <span className="font-num font-semibold text-slate-900">
                    +{formatCurrency(projection.weeklyPayoutCents)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">
                    Gains totaux ({plan.durationDays} jours)
                  </span>
                  <span className="font-num font-semibold text-slate-900">
                    +{formatCurrency(projection.totalYieldCents)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5">
                  <span className="font-semibold text-slate-900">
                    Total perçu (capital + gains)
                  </span>
                  <span className="font-num text-base font-bold text-slate-900">
                    {formatCurrency(projection.totalReturnCents)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {plan.liquidityLabel} • Premier versement disponible 24h après
                  l&apos;activation.
                </p>
              </div>
            )}
          </>
        )}

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading || !plan}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmer ({formatCurrency(amountCents, true)})
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface WithdrawModalProps {
  open: boolean;
  onClose: () => void;
  availableBalanceCents: number;
  remainingDailyLimitCents: number;
  defaultPayoutType: string;
  defaultPayoutValue: string;
  defaultRecipientName: string;
  onSuccess: () => Promise<void> | void;
}

export function WithdrawModal(props: WithdrawModalProps) {
  if (!props.open) return null;
  return <WithdrawModalContent {...props} />;
}

function WithdrawModalContent({
  open,
  onClose,
  availableBalanceCents,
  remainingDailyLimitCents,
  defaultPayoutType,
  defaultPayoutValue,
  defaultRecipientName,
  onSuccess,
}: WithdrawModalProps) {
  const { notify } = useToast();
  const maxWithdrawableCents = Math.min(
    availableBalanceCents,
    remainingDailyLimitCents
  );
  const [amount, setAmount] = useState(() =>
    maxWithdrawableCents >= 50_000
      ? String(Math.floor(Math.min(maxWithdrawableCents, 5_000_000) / 100))
      : ""
  );
  const [methodType, setMethodType] = useState<
    "wave" | "mobile_money" | "sepa" | "card"
  >(
    defaultPayoutType === "wave" ||
      defaultPayoutType === "card" ||
      defaultPayoutType === "sepa"
      ? defaultPayoutType
      : "mobile_money"
  );
  const [destination, setDestination] = useState(
    defaultPayoutValue === "Non renseigné" ? "" : defaultPayoutValue
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amountFcfa = Math.round(
      Number(amount.replace(/\s+/g, "").replace(",", "."))
    );
    if (!Number.isFinite(amountFcfa) || amountFcfa < 500) {
      setError("Le montant minimum de retrait est de 500 FCFA.");
      return;
    }
    if (amountFcfa * 100 > availableBalanceCents) {
      setError("Solde disponible insuffisant.");
      return;
    }
    if (destination.trim().length < 5) {
      setError("Veuillez indiquer une destination de retrait valide.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountFcfa,
          methodType,
          destination: destination.trim(),
          recipientName: defaultRecipientName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible de traiter le retrait.");
        return;
      }
      notify(
        data.message,
        "success",
        methodType === "wave" ? "Simulation Wave Money" : "Retrait effectué"
      );
      await onSuccess();
      onClose();
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Retirer des fonds"
      subtitle="Transfert quotidien sans frais depuis votre solde disponible en FCFA."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <div>
            <p className="text-slate-500">Solde retirable</p>
            <p className="mt-0.5 font-num text-sm font-bold text-slate-900 sm:text-base">
              {formatCurrency(availableBalanceCents)}
            </p>
          </div>
          <div className="border-l border-slate-200 pl-3">
            <p className="text-slate-500">Plafond restant (24h)</p>
            <p className="mt-0.5 font-num text-sm font-bold text-emerald-700 sm:text-base">
              {formatCurrency(remainingDailyLimitCents, true)}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Montant à retirer (FCFA)
          </label>
          <div className="relative mt-1.5">
            <input
              type="number"
              inputMode="numeric"
              min={500}
              step="100"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="10000"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-4 pr-16 font-num text-xl font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15"
              required
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-num text-sm font-semibold text-slate-400">
              FCFA
            </span>
          </div>
          {maxWithdrawableCents >= 50_000 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {[0.25, 0.5, 0.75, 1].map((r) => {
                const fcfa = Math.floor((maxWithdrawableCents * r) / 100);
                if (fcfa < 500) return null;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAmount(String(fcfa))}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    {r === 1 ? "Tout retirer" : `${r * 100} %`}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Canal de retrait
          </label>
          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: "wave" as const, label: "Wave Money (Démo)", brand: "wave" as const },
              { id: "mobile_money" as const, label: "Mobile Money", brand: "mobile_money" as const },
              { id: "sepa" as const, label: "Virement" },
              { id: "card" as const, label: "Carte bancaire", brand: "card" as const },
            ].map((item) => {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMethodType(item.id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-colors",
                    methodType === item.id
                      ? "border-emerald-600 bg-emerald-50/70 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {"brand" in item && item.brand ? (
                    <PaymentMethodBrand method={item.brand} size="compact" />
                  ) : (
                    <Building2 className="h-4 w-4" />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Démo : aucun paiement ni transfert réel n&apos;est effectué.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            {methodType === "wave"
              ? "Numéro Wave Money"
              : methodType === "mobile_money"
                ? "Numéro Mobile Money (Orange / MTN / Moov)"
                : methodType === "card"
                  ? "Carte de destination"
                  : "RIB / IBAN bancaire de destination"}
          </label>
          <input
            type={
              methodType === "wave" || methodType === "mobile_money"
                ? "tel"
                : "text"
            }
            inputMode={
              methodType === "wave" || methodType === "mobile_money"
                ? "tel"
                : methodType === "card"
                  ? "numeric"
                  : "text"
            }
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder={
              methodType === "wave" || methodType === "mobile_money"
                ? "+225 07 08 09 10 48"
                : methodType === "card"
                  ? "4532 •••• •••• 8842"
                  : "CI93 CI00 8011 1234 5678 9012"
            }
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 font-num text-base text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 sm:py-2.5 sm:text-sm"
            required
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-4 py-2.5 text-sm">
          <span className="text-emerald-900">Frais de retrait quotidien</span>
          <span className="font-num font-bold text-emerald-700">0 FCFA</span>
        </div>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading || maxWithdrawableCents < 50_000}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUpRight className="h-4 w-4" />
            )}
            Confirmer le retrait
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ClaimYieldModal({
  open,
  onClose,
  investment,
  totalAllCents,
  totalAllCount,
  defaultDestination,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  investment: EnrichedInvestment | null;
  totalAllCents: number;
  totalAllCount: number;
  defaultDestination: string;
  onSuccess: () => Promise<void> | void;
}) {
  const { notify } = useToast();
  const [mode, setMode] = useState<"balance" | "direct_withdraw">("balance");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amountCents = investment ? investment.claimableAmountCents : totalAllCents;
  const title = investment
    ? `Retirer le gain — ${investment.planName}`
    : `Collecter tous les gains (${totalAllCount} plan${totalAllCount > 1 ? "s" : ""})`;

  async function handleConfirm() {
    setError(null);
    setLoading(true);
    try {
      const url = investment
        ? `/api/investments/${investment.id}/claim`
        : "/api/investments/claim-all";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, destination: defaultDestination }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible de réclamer le gain quotidien.");
        return;
      }
      notify(
        data.message,
        "success",
        mode === "direct_withdraw" &&
          defaultDestination.startsWith("Wave Money (Démo)")
          ? "Simulation Wave Money"
          : "Gain quotidien versé"
      );
      await onSuccess();
      onClose();
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Choisissez où recevoir votre rendement quotidien immédiatement."
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Montant disponible maintenant
          </p>
          <p className="mt-1 font-num text-2xl font-bold tracking-tight text-emerald-800 sm:text-3xl">
            +{formatCurrency(amountCents)}
          </p>
          {investment && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-emerald-700/90">
              <PlatformBadge slug={investment.planSlug} size="xs" />
              <span>
                {investment.planName} • {investment.claimableDays} cycle
                {investment.claimableDays > 1 ? "s" : ""} • Jour{" "}
                {investment.daysClaimed + investment.claimableDays}/
                {investment.durationDays}
              </span>
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => setMode("balance")}
            className={cn(
              "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all",
              mode === "balance"
                ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600"
                : "border-slate-200 bg-white hover:border-slate-300"
            )}
          >
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Wallet className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">
                  Créditer mon solde disponible
                </p>
                {mode === "balance" && (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Instantané et gratuit. Idéal pour passer vers une formule
                supérieure ou retirer un montant groupé.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode("direct_withdraw")}
            className={cn(
              "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all",
              mode === "direct_withdraw"
                ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600"
                : "border-slate-200 bg-white hover:border-slate-300"
            )}
          >
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <ArrowUpRight className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">
                  Retirer directement vers mon compte
                </p>
                {mode === "direct_withdraw" && (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                Envoi immédiat (0 FCFA frais) vers :{" "}
                <span className="font-num font-medium text-slate-700">
                  {defaultDestination}
                </span>
              </p>
            </div>
          </button>
        </div>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "balance" ? "Ajouter au solde" : "Retirer maintenant"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function EarlyExitModal({
  open,
  onClose,
  investment,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  investment: EnrichedInvestment | null;
  onSuccess: () => Promise<void> | void;
}) {
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!investment) return null;

  const totalRefundCents =
    investment.earlyExitNetCents + investment.claimableAmountCents;

  async function handleConfirm() {
    if (!investment) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/investments/${investment.id}/withdraw-capital`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible de retirer le capital.");
        return;
      }
      notify(data.message, "success", "Capital restitué");
      await onSuccess();
      onClose();
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Retirer le capital investi"
      subtitle={`Clôture flexible du plan ${investment.planName}.`}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            Votre capital sera immédiatement crédité sur votre solde disponible
            et cet investissement cessera de générer des rendements quotidiens.
            Vos gains déjà encaissés (
            <strong className="font-num">
              {formatCurrency(investment.totalWithdrawnCents)}
            </strong>
            ) vous restent intégralement acquis.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">Capital initial investi</span>
            <span className="font-num font-semibold text-slate-900">
              {formatCurrency(investment.amountCents)}
            </span>
          </div>
          {investment.claimableAmountCents > 0 && (
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Gains quotidiens acquis inclus</span>
              <span className="font-num font-semibold text-emerald-600">
                +{formatCurrency(investment.claimableAmountCents)}
              </span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span className="text-slate-600">
              Frais de sortie anticipée ({formatRateBps(investment.earlyExitFeeBps)})
            </span>
            <span className="font-num font-semibold text-slate-700">
              {investment.earlyExitFeeCents > 0
                ? `-${formatCurrency(investment.earlyExitFeeCents)}`
                : "0 FCFA (Gratuit)"}
            </span>
          </div>
          <div className="flex justify-between gap-2 border-t border-slate-200 pt-2.5">
            <span className="font-semibold text-slate-900">
              Montant crédité au solde
            </span>
            <span className="font-num text-base font-bold text-slate-900">
              {formatCurrency(totalRefundCents)}
            </span>
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            Garder actif
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 sm:h-auto sm:rounded-lg sm:py-2.5"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Retirer {formatCurrency(totalRefundCents, true)}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
