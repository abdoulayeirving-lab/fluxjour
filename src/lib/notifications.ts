import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  investmentPlans,
  investments,
  notifications,
} from "@/db/schema";
import { formatCurrency } from "@/lib/format";
import { sendPushNotification } from "@/lib/push";
import { MS_PER_DAY } from "@/lib/yield";

export type NotificationType =
  | "renewal"
  | "renewal_soon"
  | "badge"
  | "withdrawal"
  | "system";

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  investmentId: string | null;
  readAt: string | null;
  createdAt: string;
}

/** Fenêtre préalable au renouvellement pour une notification "bientôt". */
const RENEWAL_SOON_WINDOW_MS = 60 * 60 * 1000; // 1 heure

export async function listNotifications(
  userId: string,
  limit = 40
): Promise<{ items: AppNotification[]; unreadCount: number }> {
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);

  const [unread] = await db
    .select({ value: sql<number>`COUNT(*)`.mapWith(Number) })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));

  return {
    items: rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link,
      investmentId: n.investmentId,
      readAt: n.readAt ? new Date(n.readAt).toISOString() : null,
      createdAt: new Date(n.createdAt).toISOString(),
    })),
    unreadCount: Number(unread?.value ?? 0),
  };
}

export async function createNotification(
  userId: string,
  input: {
    type: NotificationType;
    title: string;
    body: string;
    link?: string | null;
    investmentId?: string | null;
    dedupeKey?: string | null;
    createdAt?: Date;
  }
): Promise<void> {
  const [created] = await db
    .insert(notifications)
    .values({
      userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
      investmentId: input.investmentId ?? null,
      dedupeKey: input.dedupeKey ?? null,
      createdAt: input.createdAt ?? new Date(),
    })
    .onConflictDoNothing({ target: notifications.dedupeKey })
    .returning({
      id: notifications.id,
      title: notifications.title,
      body: notifications.body,
      link: notifications.link,
    });

  if (created) {
    await deliverPushNotification(userId, created);
  }
}

async function deliverPushNotification(
  userId: string,
  notification: {
    id: string;
    title: string;
    body: string;
    link: string | null;
  }
): Promise<void> {
  try {
    await sendPushNotification(userId, notification);
  } catch (error) {
    console.error("Push notification delivery error:", error);
  }
}

/**
 * Scanne les investissements actifs et crée les notifications de renouvellement :
 *  - `renewal`      : un ou plusieurs cycles de 24h sont terminés, gains prêts.
 *  - `renewal_soon` : le prochain renouvellement arrive dans moins d'une heure.
 * Les clés `dedupeKey` garantissent une notification unique par renouvellement.
 */
export async function syncRenewalNotifications(userId: string): Promise<void> {
  const now = new Date();
  const nowMs = now.getTime();

  const activeRows = await db
    .select({
      investment: investments,
      planName: investmentPlans.name,
    })
    .from(investments)
    .innerJoin(investmentPlans, eq(investments.planId, investmentPlans.id))
    .where(and(eq(investments.userId, userId), eq(investments.status, "active")));

  const toInsert: Array<{
    type: NotificationType;
    title: string;
    body: string;
    investmentId: string;
    dedupeKey: string;
  }> = [];

  for (const row of activeRows) {
    const inv = row.investment;
    const remainingDays = Math.max(0, inv.durationDays - inv.daysClaimed);
    if (remainingDays <= 0) continue;

    const lastClaimedMs = new Date(inv.lastClaimedAt).getTime();
    const elapsedMs = Math.max(0, nowMs - lastClaimedMs);
    const claimableDays = Math.min(
      Math.floor(elapsedMs / MS_PER_DAY),
      remainingDays
    );
    const dailyPayoutCents = Number(inv.dailyPayoutCents);
    const planName = row.planName;

    if (claimableDays > 0) {
      const payoutCents = claimableDays * dailyPayoutCents;
      toInsert.push({
        type: "renewal",
        title:
          claimableDays > 1
            ? `${claimableDays} renouvellements disponibles`
            : "Renouvellement disponible",
        body:
          `${planName} : ${claimableDays > 1 ? `${claimableDays} cycles de 24h sont` : "un cycle de 24h s'est"} ` +
          `terminé${claimableDays > 1 ? "s" : ""}. +${formatCurrency(payoutCents)} ` +
          `prêts à retirer.`,
        investmentId: inv.id,
        // Un seul message par renouvellement (clé : investissement + jours déjà pris)
        dedupeKey: `renewal:${inv.id}:${inv.daysClaimed}`,
      });
    } else {
      const nextClaimAtMs = lastClaimedMs + MS_PER_DAY;
      const remainingMs = nextClaimAtMs - nowMs;
      if (remainingMs > 0 && remainingMs <= RENEWAL_SOON_WINDOW_MS) {
        const minutesLeft = Math.max(1, Math.round(remainingMs / 60_000));
        toInsert.push({
          type: "renewal_soon",
          title: "Renouvellement imminent",
          body: `${planName} : le prochain cycle de 24h se termine dans environ ${minutesLeft} min. +${formatCurrency(dailyPayoutCents)} seront disponibles.`,
          investmentId: inv.id,
          dedupeKey: `renewal_soon:${inv.id}:${inv.daysClaimed}`,
        });
      }
    }
  }

  if (toInsert.length === 0) return;

  // Dédoublonnage local (un même renouvellement ne doit pas figurer deux fois)
  const seen = new Set<string>();
  const uniqueInserts = toInsert.filter((n) => {
    if (seen.has(n.dedupeKey)) return false;
    seen.add(n.dedupeKey);
    return true;
  });

  const inserted = await db
    .insert(notifications)
    .values(
      uniqueInserts.map((n) => ({
        userId,
        type: n.type,
        title: n.title,
        body: n.body,
        link: "/dashboard",
        investmentId: n.investmentId,
        dedupeKey: n.dedupeKey,
      }))
    )
    .onConflictDoNothing({ target: notifications.dedupeKey })
    .returning({
      id: notifications.id,
      title: notifications.title,
      body: notifications.body,
      link: notifications.link,
    });

  await Promise.all(
    inserted.map((notification) =>
      deliverPushNotification(userId, notification)
    )
  );
}

export async function syncAllRenewalNotifications(): Promise<number> {
  const activeUsers = await db
    .selectDistinct({ userId: investments.userId })
    .from(investments)
    .where(eq(investments.status, "active"));

  for (const { userId } of activeUsers) {
    await syncRenewalNotifications(userId);
  }

  return activeUsers.length;
}

export async function markNotificationRead(
  userId: string,
  id: string
): Promise<boolean> {
  const [updated] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, id),
        eq(notifications.userId, userId),
        isNull(notifications.readAt)
      )
    )
    .returning({ id: notifications.id });

  if (updated) return true;

  // Vérifie qu'il existe bien (déjà lu)
  const [existing] = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .limit(1);
  return Boolean(existing);
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

/** Marque les notifications de renouvellement d'un investissement comme lues. */
export async function markInvestmentRenewalNotificationsRead(
  userId: string,
  investmentId: string
): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.investmentId, investmentId),
        isNull(notifications.readAt),
        sql`${notifications.type} IN ('renewal', 'renewal_soon')`
      )
    );
}

/** Marque toutes les notifications de renouvellement en attente d'un utilisateur comme lues. */
export async function markAllRenewalNotificationsRead(
  userId: string
): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, userId),
        isNull(notifications.readAt),
        sql`${notifications.type} IN ('renewal', 'renewal_soon')`
      )
    );
}
