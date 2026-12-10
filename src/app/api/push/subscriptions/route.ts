import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const subscriptionSchema = z.object({
  endpoint: z
    .string()
    .url()
    .refine((endpoint) => new URL(endpoint).protocol === "https:"),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

const endpointSchema = z.object({
  endpoint: z.string().url(),
});

async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const input = subscriptionSchema.safeParse(await readJson(request));
    if (!input.success) {
      return NextResponse.json(
        { error: "Abonnement de notification invalide." },
        { status: 400 }
      );
    }

    const { endpoint, keys } = input.data;
    await db
      .insert(pushSubscriptions)
      .values({
        userId: user.id,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      })
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: {
          userId: user.id,
          p256dh: keys.p256dh,
          auth: keys.auth,
          updatedAt: new Date(),
        },
      });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Push subscription POST error:", error);
    return NextResponse.json(
      { error: "Impossible d'activer les notifications du navigateur." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const input = endpointSchema.safeParse(await readJson(request));
    if (!input.success) {
      return NextResponse.json(
        { error: "Abonnement de notification invalide." },
        { status: 400 }
      );
    }

    await db
      .delete(pushSubscriptions)
      .where(
        and(
          eq(pushSubscriptions.userId, user.id),
          eq(pushSubscriptions.endpoint, input.data.endpoint)
        )
      );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Push subscription DELETE error:", error);
    return NextResponse.json(
      { error: "Impossible de désactiver les notifications du navigateur." },
      { status: 500 }
    );
  }
}
