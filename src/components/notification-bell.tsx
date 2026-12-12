"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Award,
  Bell,
  Check,
  CheckCheck,
  Clock,
  Flame,
  Info,
  Loader2,
  Send,
  TrendingUp,
  X,
} from "lucide-react";
import { cn, formatRelativeFR } from "@/lib/format";
import type { AppNotification } from "@/lib/notifications";
import { useToast } from "@/components/toast-provider";

type FilterTab = "all" | "renewal" | "badge";
type BrowserPushStatus =
  | "checking"
  | "enabled"
  | "disabled"
  | "denied"
  | "unsupported";

function decodeVapidPublicKey(value: string): ArrayBuffer {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const decoded = window.atob(base64);
  const buffer = new ArrayBuffer(decoded.length);
  const bytes = new Uint8Array(buffer);

  for (let index = 0; index < decoded.length; index += 1) {
    bytes[index] = decoded.charCodeAt(index);
  }
  return buffer;
}

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: "all", label: "Tout" },
  { id: "renewal", label: "Renouvellements" },
  { id: "badge", label: "Badges" },
];

function NotificationIcon({ type }: { type: string }) {
  const cls = "h-4 w-4";
  switch (type) {
    case "renewal":
      return <Flame className={cn(cls, "text-emerald-600")} />;
    case "renewal_soon":
      return <Clock className={cn(cls, "text-amber-600")} />;
    case "badge":
      return <Award className={cn(cls, "text-amber-500")} />;
    case "withdrawal":
      return <Send className={cn(cls, "text-blue-600")} />;
    case "renewal_ready":
      return <TrendingUp className={cn(cls, "text-emerald-600")} />;
    default:
      return <Info className={cn(cls, "text-slate-500")} />;
  }
}

function typeLabel(type: string): string {
  switch (type) {
    case "renewal":
      return "Renouvellement disponible";
    case "renewal_soon":
      return "Renouvellement imminent";
    case "badge":
      return "Badge débloqué";
    case "withdrawal":
      return "Retrait";
    case "system":
      return "Information";
    default:
      return type;
  }
}

export function NotificationBell({ enabled }: { enabled: boolean }) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pushStatus, setPushStatus] =
    useState<BrowserPushStatus>("checking");
  const [pushBusy, setPushBusy] = useState(false);
  const [filter, setFilter] = useState<FilterTab>("all");
  const panelRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!enabled) return;
    try {
      setLoading(true);
      const res = await fetch("/api/notifications?limit=50", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch {
      /* silencieux */
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const initialTimer = setTimeout(() => void load(), 0);
    const id = setInterval(() => void load(), 30_000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(id);
    };
  }, [enabled, load]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  async function markRead(notification: AppNotification) {
    if (!notification.readAt) {
      setItems((prev) =>
        prev.map((n) =>
          n.id === notification.id ? { ...n, readAt: new Date().toISOString() } : n
        )
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await fetch(`/api/notifications/${notification.id}/read`, { method: "POST" });
      } catch {
        /* resync */
      }
      void load();
    }
  }

  async function markAllRead() {
    setItems((prev) =>
      prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
    );
    setUnreadCount(0);
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
    } catch {
      /* resync */
    }
    void load();
  }

  async function refreshBrowserPushStatus() {
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setPushStatus("unsupported");
      return;
    }

    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      setPushStatus(
        subscription
          ? "enabled"
          : Notification.permission === "denied"
            ? "denied"
            : "disabled"
      );
    } catch (error) {
      console.error("Browser push status check failed:", error);
      setPushStatus("disabled");
    }
  }

  async function toggleBrowserPush() {
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setPushStatus("unsupported");
      return;
    }

    setPushBusy(true);
    try {
      if (pushStatus === "enabled") {
        const registration = await navigator.serviceWorker.getRegistration("/");
        const subscription = await registration?.pushManager.getSubscription();
        if (!subscription) {
          setPushStatus("disabled");
          return;
        }

        const response = await fetch("/api/push/subscriptions", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        if (!response.ok) {
          throw new Error("Impossible de désactiver les notifications.");
        }

        await subscription.unsubscribe();
        setPushStatus("disabled");
        notify("Notifications du navigateur désactivées.", "success");
        return;
      }

      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();
      if (permission !== "granted") {
        setPushStatus(permission === "denied" ? "denied" : "disabled");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      let createdSubscription = false;

      if (!subscription) {
        const keyResponse = await fetch("/api/push/vapid-public-key", {
          cache: "no-store",
        });
        if (!keyResponse.ok) {
          throw new Error("Les notifications push ne sont pas configurées.");
        }

        const { publicKey } = (await keyResponse.json()) as {
          publicKey: string;
        };
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidPublicKey(publicKey),
        });
        createdSubscription = true;
      }

      const response = await fetch("/api/push/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });
      if (!response.ok) {
        if (createdSubscription) await subscription.unsubscribe();
        throw new Error("Impossible d'enregistrer cet appareil.");
      }

      setPushStatus("enabled");
      notify("Notifications du navigateur activées.", "success");
    } catch (error) {
      console.error("Browser push subscription failed:", error);
      setPushStatus("disabled");
      notify(
        error instanceof Error
          ? error.message
          : "Impossible de configurer les notifications du navigateur.",
        "error"
      );
    } finally {
      setPushBusy(false);
    }
  }

  const visibleItems = items.filter((n) => {
    if (filter === "renewal")
      return n.type === "renewal" || n.type === "renewal_soon";
    if (filter === "badge") return n.type === "badge";
    return true;
  });

  const renewalUnread = items.filter(
    (n) =>
      !n.readAt && (n.type === "renewal" || n.type === "renewal_soon")
  ).length;

  if (!enabled) return null;

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);
          if (nextOpen) {
            void load();
            void refreshBrowserPushStatus();
          }
        }}
        aria-expanded={open}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} non lues)` : ""}`}
        title="Notifications de renouvellement & alertes"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-fade-slide absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
          {/* En-tête */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-slate-900">Notifications</p>
              <p className="text-[11px] text-slate-500">
                {renewalUnread > 0
                  ? `${renewalUnread} renouvellement${renewalUnread > 1 ? "s" : ""} en attente`
                  : "Renouvellements, badges et alertes"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  title="Tout marquer comme lu"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Tout lire
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800">
                Notifications du navigateur
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {pushStatus === "enabled"
                  ? "Actives sur cet appareil."
                  : pushStatus === "denied"
                    ? "Autorisez-les dans les paramètres du navigateur."
                    : pushStatus === "unsupported"
                      ? "Non prises en charge par ce navigateur."
                      : pushStatus === "checking"
                        ? "Vérification..."
                        : "Recevez les alertes même si le site est fermé."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggleBrowserPush()}
              disabled={
                pushBusy ||
                pushStatus === "checking" ||
                pushStatus === "denied" ||
                pushStatus === "unsupported"
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pushBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : null}
              {pushStatus === "enabled" ? "Désactiver" : "Activer"}
            </button>
          </div>

          {/* Filtres */}
          <div className="flex gap-1 border-b border-slate-100 bg-slate-50/70 px-3 py-2">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  filter === tab.id
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Liste */}
          <div className="max-h-96 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-500">
                Chargement...
              </p>
            ) : visibleItems.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell className="mx-auto h-5 w-5 text-slate-300" />
                <p className="mt-2 text-xs font-medium text-slate-600">
                  Aucune notification
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Vous serez prévenu quand un cycle de 24h se termine et quand un
                  badge est débloqué.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {visibleItems.map((n) => {
                  const unread = !n.readAt;
                  const content = (
                    <div className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50/80">
                      <div
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                          unread
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-slate-200 bg-slate-50"
                        )}
                      >
                        <NotificationIcon type={n.type} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={cn(
                              "truncate text-xs",
                              unread
                                ? "font-bold text-slate-900"
                                : "font-semibold text-slate-700"
                            )}
                          >
                            {n.title}
                          </p>
                          {unread && (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-500">
                          {n.body}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {typeLabel(n.type)} • {formatRelativeFR(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  );

                  return (
                    <li key={n.id} className={cn(unread && "bg-emerald-50/30")}>
                      <div className="flex items-stretch">
                        {n.link ? (
                          <Link
                            href={n.link}
                            onClick={() => {
                              void markRead(n);
                              setOpen(false);
                            }}
                            className="min-w-0 flex-1"
                          >
                            {content}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void markRead(n)}
                            className="min-w-0 flex-1 text-left"
                          >
                            {content}
                          </button>
                        )}
                        {unread && (
                          <button
                            type="button"
                            onClick={() => void markRead(n)}
                            title="Marquer comme lu"
                            className="px-3 text-slate-400 transition-colors hover:text-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Pied */}
          <div className="border-t border-slate-100 px-4 py-2.5">
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Voir mon tableau de bord →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
