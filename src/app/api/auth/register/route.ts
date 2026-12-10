import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  hashPassword,
  setSessionCookie,
  toSafeUser,
} from "@/lib/auth";
import { ensurePlansSeeded } from "@/db/seed-data";
import { safeEvaluateBadges } from "@/lib/badges";
import {
  createUserWithReferralCode,
  getActiveReferrerByCode,
  InvalidReferralCodeError,
  REFERRAL_CODE_PATTERN,
  REFERRAL_REWARD_CENTS,
} from "@/lib/referrals";

const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Veuillez saisir votre nom complet (2 caractères minimum).")
    .max(80, "Le nom complet est trop long."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Veuillez saisir une adresse e-mail valide."),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
    .max(128, "Le mot de passe est trop long."),
  referralCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(REFERRAL_CODE_PATTERN, "Code de parrainage invalide.")
    .optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides." },
        { status: 400 }
      );
    }

    const { fullName, email, password, referralCode } = parsed.data;

    await ensurePlansSeeded();

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing[0]) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cette adresse e-mail." },
        { status: 409 }
      );
    }

    const referrer = referralCode
      ? await getActiveReferrerByCode(referralCode)
      : null;
    if (referralCode && !referrer) {
      return NextResponse.json(
        { error: "Ce code de parrainage n'est pas valide." },
        { status: 400 }
      );
    }

    const created = await createUserWithReferralCode({
        fullName,
        email,
        passwordHash: hashPassword(password),
        role: "user",
        availableBalanceCents: 0,
        dailyWithdrawalLimitCents: 5_000_000_000, // 50 000 000 FCFA / jour
        defaultPayoutType: "mobile_money",
        defaultPayoutLabel: "Mobile Money principal",
        defaultPayoutValue: "Non renseigné",
        ...(referrer ? { referredByUserId: referrer.id } : {}),
      });

    if (!created) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cette adresse e-mail." },
        { status: 409 }
      );
    }

    const { rawToken, expiresAt } = await createSession(created.id);
    await setSessionCookie(rawToken, expiresAt, request);

    await safeEvaluateBadges(created.id);

    return NextResponse.json(
      {
        user: toSafeUser(created),
        message: "Compte créé avec succès.",
        referralBonusGranted: Boolean(referrer),
        referralRewardCents: referrer ? REFERRAL_REWARD_CENTS : 0,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof InvalidReferralCodeError) {
      return NextResponse.json(
        { error: "Ce code de parrainage n'est pas valide." },
        { status: 400 }
      );
    }
    const pgCode =
      (error as { code?: string; cause?: { code?: string } })?.code ??
      (error as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === "23505") {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cette adresse e-mail." },
        { status: 409 }
      );
    }
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Impossible de créer le compte pour le moment." },
      { status: 500 }
    );
  }
}
