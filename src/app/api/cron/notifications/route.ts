import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { syncAllRenewalNotifications } from "@/lib/notifications";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  if (!secret || token.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(secret));
}

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: "Le secret des tâches planifiées n'est pas configuré." },
      { status: 503 }
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  try {
    const usersScanned = await syncAllRenewalNotifications();
    return NextResponse.json({ ok: true, usersScanned });
  } catch (error) {
    console.error("Scheduled push notifications failed:", error);
    return NextResponse.json(
      { error: "Impossible de traiter les notifications planifiées." },
      { status: 500 }
    );
  }
}
