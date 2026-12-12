import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Vous devez être connecté." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const confirmation = typeof body?.confirmation === "string"
      ? body.confirmation.trim().toLowerCase()
      : "";

    if (confirmation !== user.email.trim().toLowerCase()) {
      return NextResponse.json(
        { error: "La confirmation ne correspond pas à votre adresse e-mail." },
        { status: 400 }
      );
    }

    await db.delete(users).where(eq(users.id, user.id));
    await clearSessionCookie();

    return NextResponse.json({
      ok: true,
      message: "Votre compte a été supprimé définitivement.",
    });
  } catch (error) {
    console.error("Delete account error:", error);
    return NextResponse.json(
      { error: "Impossible de supprimer votre compte." },
      { status: 500 }
    );
  }
}
