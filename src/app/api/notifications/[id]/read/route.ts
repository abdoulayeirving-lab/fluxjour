import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { markNotificationRead } from "@/lib/notifications";

const idSchema = z.string().uuid();

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    if (!idSchema.safeParse(id).success) {
      return NextResponse.json(
        { error: "Identifiant de notification invalide." },
        { status: 400 }
      );
    }

    const found = await markNotificationRead(user.id, id);
    if (!found) {
      return NextResponse.json(
        { error: "Notification introuvable." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Notification read POST error:", error);
    return NextResponse.json(
      { error: "Impossible de marquer la notification comme lue." },
      { status: 500 }
    );
  }
}
