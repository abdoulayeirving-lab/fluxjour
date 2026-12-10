import { NextResponse } from "next/server";
import { createSession, setSessionCookie, toSafeUser } from "@/lib/auth";
import { ensureDemoUserSeeded } from "@/db/seed-data";

export async function POST(request: Request) {
  try {
    const demoUser = await ensureDemoUserSeeded();
    const { rawToken, expiresAt } = await createSession(demoUser.id);
    await setSessionCookie(rawToken, expiresAt, request);

    return NextResponse.json({
      user: toSafeUser(demoUser),
      message: "Connecté à l'espace investisseur de démonstration.",
    });
  } catch (error) {
    console.error("Demo login error:", error);
    return NextResponse.json(
      { error: "Impossible d'ouvrir le compte de démonstration." },
      { status: 500 }
    );
  }
}
