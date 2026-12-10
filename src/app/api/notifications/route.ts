import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  listNotifications,
  syncRenewalNotifications,
} from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type")?.trim() ?? "";
    const unreadOnly = searchParams.get("unread") === "1";
    const limitParam = Number(searchParams.get("limit") ?? 40);
    const limit = Number.isFinite(limitParam)
      ? Math.min(100, Math.max(1, Math.round(limitParam)))
      : 40;

    // Met à jour les notifications de renouvellement avant de lister
    try {
      await syncRenewalNotifications(user.id);
    } catch (error) {
      console.error("syncRenewalNotifications error:", error);
    }

    const { items, unreadCount } = await listNotifications(user.id, 100);

    let filtered = items;
    if (type && type !== "all") {
      if (type === "renewal") {
        filtered = filtered.filter(
          (n) => n.type === "renewal" || n.type === "renewal_soon"
        );
      } else {
        filtered = filtered.filter((n) => n.type === type);
      }
    }
    if (unreadOnly) filtered = filtered.filter((n) => n.readAt === null);

    return NextResponse.json({
      items: filtered.slice(0, limit),
      unreadCount,
      totalCount: items.length,
    });
  } catch (error) {
    console.error("Notifications GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger les notifications." },
      { status: 500 }
    );
  }
}
