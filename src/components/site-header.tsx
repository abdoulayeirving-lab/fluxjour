"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ChevronDown,
  CalendarCheck,
  LogOut,
  Trash2,
  Wallet,
  LayoutDashboard,
  Layers,
  Clock,
  Home,
  ShieldCheck,
  GraduationCap,
  Award,
  BriefcaseBusiness,
  Receipt,
  UserPlus,
} from "lucide-react";
import { FluxJourLogo } from "@/components/logo";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { NotificationBell } from "@/components/notification-bell";
import { cn, formatCurrency, getInitials } from "@/lib/format";
import { useToast } from "@/components/toast-provider";

export interface HeaderUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  availableBalanceCents: number;
}

interface SiteHeaderProps {
  user: HeaderUser | null;
  isAdmin?: boolean;
}

const NAV_ITEMS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/plans", label: "Plans", icon: Layers },
  { href: "/investments", label: "Investissements", icon: BriefcaseBusiness },
  { href: "/apprentissage", label: "Apprentissage", icon: GraduationCap },
];

export function SiteHeader({ user, isAdmin = false }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { notify } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setMenuOpen(false);
      setAccountSheetOpen(false);
      notify("Vous avez été déconnecté.", "info");
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleDeleteAccount() {
    if (!user) return;
    setDeletingAccount(true);
    try {
      const res = await fetch("/api/auth/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deleteConfirmation }),
      });
      const payload = await res.json();
      if (!res.ok) {
        notify(payload.error ?? "Impossible de supprimer le compte.", "error");
        return;
      }
      setDeleteModalOpen(false);
      setDeleteConfirmation("");
      setMenuOpen(false);
      setAccountSheetOpen(false);
      notify(payload.message, "success", "Compte supprimé");
      router.push("/");
      router.refresh();
    } catch {
      notify("Erreur réseau lors de la suppression.", "error");
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3.5 sm:px-6 md:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-7">
            <Link
              href={user ? "/dashboard" : "/"}
              className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <FluxJourLogo size="sm" className="md:hidden" />
              <FluxJourLogo size="md" className="hidden md:inline-flex" />
            </Link>

            <nav
              aria-label="Navigation principale"
              className="hidden items-center gap-1 md:flex"
            >
              {NAV_ITEMS.filter((item) => !user || item.href !== "/").map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-slate-100 font-semibold text-slate-900"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Desktop Right Area */}
          <div className="hidden shrink-0 items-center gap-3 md:flex">
            {user ? (
              <>
                <NotificationBell enabled={Boolean(user)} />

                <Link
                  href="/wallet"
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50/50"
                  title="Solde disponible dans votre portefeuille"
                >
                  <Wallet className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="font-num font-semibold text-slate-900">
                    {formatCurrency(user.availableBalanceCents)}
                  </span>
                </Link>

                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-expanded={menuOpen}
                    className="inline-flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-200 hover:bg-slate-50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                      {getInitials(user.fullName)}
                    </span>
                    <span className="whitespace-nowrap text-slate-900">
                      Mon compte
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>

                  {menuOpen && (
                    <div className="animate-fade-slide absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/8">
                      <div className="border-b border-slate-100 px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {user.fullName}
                          </p>
                          {user.role === "demo" && (
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              Démo
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-slate-500">
                          {user.email}
                        </p>
                      </div>
                      <div className="py-1">
                        {isAdmin && (
                          <Link
                            href="/admin"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            <ShieldCheck className="h-4 w-4" />
                            Centre de contrôle
                          </Link>
                        )}
                        <Link
                          href="/dashboard"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <LayoutDashboard className="h-4 w-4 text-slate-400" />
                          Tableau de bord
                        </Link>
                        <Link
                          href="/wallet"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Wallet className="h-4 w-4 text-slate-400" />
                          Portefeuille &amp; Retraits
                        </Link>
                        <Link
                          href="/referrals"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <UserPlus className="h-4 w-4 text-slate-400" />
                          Parrainage
                        </Link>
                        <Link
                          href="/withdrawals"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Receipt className="h-4 w-4 text-slate-400" />
                          Suivi des retraits
                        </Link>
                        <Link
                          href="/history"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Clock className="h-4 w-4 text-slate-400" />
                          Historique complet
                        </Link>
                        <Link
                          href="/weekly-report"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <CalendarCheck className="h-4 w-4 text-slate-400" />
                          Rapport hebdomadaire
                        </Link>
                        <Link
                          href="/badges"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Award className="h-4 w-4 text-slate-400" />
                          Mon parcours et mes badges
                        </Link>
                        <Link
                          href="/apprentissage"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <GraduationCap className="h-4 w-4 text-slate-400" />
                          Centre d&apos;apprentissage
                        </Link>
                      </div>
                      <div className="border-t border-slate-100 pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          disabled={loggingOut}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" />
                          {loggingOut ? "Déconnexion..." : "Se déconnecter"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            setDeleteConfirmation("");
                            setDeleteModalOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                          Supprimer mon compte
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  Connexion
                </Link>
                <Link
                  href="/register"
                  className="shrink-0 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Créer un compte
                </Link>
              </>
            )}
          </div>

          {/* Mobile App Top Actions */}
          <div className="flex shrink-0 items-center gap-2 md:hidden">
            {user ? (
              <>
                <NotificationBell enabled={Boolean(user)} />
                <Link
                  href="/wallet"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-num text-[11px] font-bold text-slate-900 active:scale-95 transition-transform"
                >
                  <Wallet className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>{formatCurrency(user.availableBalanceCents, true)}</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 active:bg-slate-100"
                >
                  Connexion
                </Link>
                <Link
                  href="/register"
                  className="whitespace-nowrap rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white active:scale-95 transition-transform"
                >
                  S&apos;inscrire
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Profile Bottom Sheet */}
      {user && accountSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/45 backdrop-blur-[2px] md:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setAccountSheetOpen(false);
          }}
        >
          <div className="animate-sheet-up w-full rounded-t-3xl bg-white px-5 pb-6 pt-3 shadow-2xl pb-safe">
            <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-slate-200" />
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                {getInitials(user.fullName)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-base font-bold text-slate-900">
                    {user.fullName}
                  </p>
                  {user.role === "demo" && (
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Démo
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">
                Solde disponible
              </span>
              <span className="font-num text-sm font-extrabold text-slate-900">
                {formatCurrency(user.availableBalanceCents)}
              </span>
            </div>

            <div className="mt-4 space-y-1.5">
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setAccountSheetOpen(false)}
                  className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 active:bg-emerald-100"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Centre de contrôle
                </Link>
              )}
              <Link
                href="/wallet"
                onClick={() => setAccountSheetOpen(false)}
                className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100"
              >
                <Wallet className="h-4 w-4 text-emerald-600" />
                Portefeuille et retraits
              </Link>
              <Link
                href="/referrals"
                onClick={() => setAccountSheetOpen(false)}
                className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100"
              >
                <UserPlus className="h-4 w-4 text-emerald-600" />
                Parrainage
              </Link>
              <Link
                href="/withdrawals"
                onClick={() => setAccountSheetOpen(false)}
                className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100"
              >
                <Receipt className="h-4 w-4 text-slate-500" />
                Suivi des retraits
              </Link>
              <Link
                href="/history"
                onClick={() => setAccountSheetOpen(false)}
                className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100"
              >
                <Clock className="h-4 w-4 text-slate-500" />
                Suivi de mes opérations
              </Link>
              <Link
                href="/weekly-report"
                onClick={() => setAccountSheetOpen(false)}
                className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100"
              >
                <CalendarCheck className="h-4 w-4 text-slate-500" />
                Rapport hebdomadaire
              </Link>
              <Link
                href="/badges"
                onClick={() => setAccountSheetOpen(false)}
                className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100"
              >
                <Award className="h-4 w-4 text-slate-500" />
                Mon parcours et mes badges
              </Link>
              <Link
                href="/apprentissage"
                onClick={() => setAccountSheetOpen(false)}
                className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100"
              >
                <GraduationCap className="h-4 w-4 text-slate-500" />
                Centre d&apos;apprentissage
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-red-600 active:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Déconnexion..." : "Se déconnecter"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountSheetOpen(false);
                  setDeleteConfirmation("");
                  setDeleteModalOpen(true);
                }}
                className="flex h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-red-700 active:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Supprimer mon compte
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAccountSheetOpen(false)}
              className="mt-3 h-11 w-full rounded-xl bg-slate-100 text-sm font-semibold text-slate-700 active:bg-slate-200"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {user && deleteModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deletingAccount) {
              setDeleteModalOpen(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-3xl border border-red-100 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 id="delete-account-title" className="mt-4 text-xl font-bold text-slate-950">
              Supprimer définitivement votre compte ?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Cette action supprimera votre profil, vos investissements, vos transactions
              et votre portefeuille. Elle ne peut pas être annulée.
            </p>
            <label className="mt-5 block">
              <span className="text-sm font-semibold text-slate-800">
                Saisissez votre adresse e-mail
              </span>
              <input
                type="email"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                placeholder={user.email}
                autoComplete="email"
                className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-4 focus:ring-red-100"
              />
            </label>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setDeleteModalOpen(false);
                  setDeleteConfirmation("");
                }}
                disabled={deletingAccount}
                className="h-12 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 active:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={
                  deletingAccount ||
                  deleteConfirmation.trim().toLowerCase() !== user.email.trim().toLowerCase()
                }
                className="h-12 rounded-xl bg-red-600 text-sm font-semibold text-white transition-colors active:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
              >
                {deletingAccount ? "Suppression..." : "Supprimer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Native Bottom Tab Bar on Mobile */}
      <MobileBottomNav
        isAuthenticated={Boolean(user)}
        onOpenAccount={() => setAccountSheetOpen(true)}
      />
    </>
  );
}
