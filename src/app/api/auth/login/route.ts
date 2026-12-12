import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  setSessionCookie,
  toSafeUser,
  verifyPassword,
} from "@/lib/auth";
import { DEMO_EMAIL, ensureDemoUserSeeded } from "@/db/seed-data";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Veuillez saisir une adresse e-mail valide."),
  password: z.string().min(1, "Veuillez saisir votre mot de passe."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Identifiants invalides." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    if (email === DEMO_EMAIL) {
      await ensureDemoUserSeeded();
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Adresse e-mail ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    if (user.status === "suspended") {
      return NextResponse.json(
        { error: "Ce compte FluxJour est suspendu. Contactez l’assistance." },
        { status: 403 }
      );
    }

    const { rawToken, expiresAt } = await createSession(user.id);
    await setSessionCookie(rawToken, expiresAt, request);

    return NextResponse.json({
      user: toSafeUser(user),
      message: "Connexion réussie.",
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la connexion." },
      { status: 500 }
    );
  }
}
