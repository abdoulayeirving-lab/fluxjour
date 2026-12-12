import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const fcfaNumberFormatter = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function centsToFcfa(cents: number): number {
  return Math.round(Number(cents) / 100);
}

export function formatFcfaNumber(amountFcfa: number): string {
  return fcfaNumberFormatter
    .format(Math.round(amountFcfa))
    .replace(/[\u202f\u00a0]/g, " ");
}

export function formatCurrency(cents: number, compact = false): string {
  const amount = centsToFcfa(cents);
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (compact && abs >= 1_000_000) {
    const millions = abs / 1_000_000;
    const formatted = millions.toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: millions >= 10 ? 1 : 2,
    });
    return `${sign}${formatted} M FCFA`;
  }

  return `${sign}${formatFcfaNumber(abs)} FCFA`;
}

export function formatSignedCurrency(
  cents: number,
  direction: "credit" | "debit",
  compact = false
): string {
  const formatted = formatCurrency(Math.abs(cents), compact);
  return direction === "credit" ? `+${formatted}` : `-${formatted}`;
}

export function formatRateBps(bps: number): string {
  const pct = bps / 100;
  return `${pct.toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} %`;
}

export function formatDateFR(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeFR(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatShortDayFR(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

export function formatRelativeFR(input: string | Date, nowMs = Date.now()): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const diffMs = nowMs - date.getTime();
  const diffSec = Math.round(diffMs / 1000);

  if (diffSec < 45) return "à l'instant";
  if (diffSec < 90) return "il y a 1 min";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `il y a ${diffHours} h`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) return "hier";
  if (diffDays < 7) return `il y a ${diffDays} j`;
  return formatDateTimeFR(date);
}

export function formatCountdown(targetIso: string | Date, nowMs: number): string {
  const targetMs =
    typeof targetIso === "string"
      ? new Date(targetIso).getTime()
      : targetIso.getTime();
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  if (diff <= 0) return "00:00:00";
  const hours = Math.floor(diff / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  const seconds = diff % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export const TRANSACTION_TYPE_META: Record<
  string,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  deposit: {
    label: "Dépôt de fonds",
    shortLabel: "Dépôt",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  investment: {
    label: "Souscription plan",
    shortLabel: "Investissement",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  daily_yield: {
    label: "Gain quotidien",
    shortLabel: "Gain jour",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  withdrawal: {
    label: "Retrait externe",
    shortLabel: "Retrait",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  capital_return: {
    label: "Retour de capital",
    shortLabel: "Capital",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
  referral_bonus: {
    label: "Prime de parrainage",
    shortLabel: "Parrainage",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
};

export const PAYOUT_METHOD_LABELS: Record<string, string> = {
  wave: "Wave Money",
  mobile_money: "Mobile Money (Orange / MTN / Moov)",
  sepa: "Virement bancaire (RIB / IBAN)",
  card: "Carte bancaire Visa / Mastercard",
};

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
