import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser, toSafeUser } from "@/lib/auth";

const payoutMethodSchema = z.object({
  defaultPayoutType: z.enum(["wave", "sepa", "card", "mobile_money"]),
  defaultPayoutLabel: z
    .string()
    .trim()
    .min(2, "Indiquez un libellé pour ce compte (ex: Ma Banque).")
    .max(60, "Le libellé est trop long."),
  defaultPayoutValue: z
    .string()
    .trim()
    .min(6, "Indiquez des coordonnées de retrait valides (IBAN, carte ou numéro).")
    .max(64, "Les coordonnées sont trop longues."),
});

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = payoutMethodSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Coordonnées invalides." },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(users)
      .set({
        defaultPayoutType: parsed.data.defaultPayoutType,
        defaultPayoutLabel: parsed.data.defaultPayoutLabel,
        defaultPayoutValue: parsed.data.defaultPayoutValue,
      })
      .where(eq(users.id, user.id))
      .returning();

    return NextResponse.json({
      user: toSafeUser(updated),
      message: "Moyen de retrait par défaut enregistré.",
    });
  } catch (error) {
    console.error("Payout method PATCH error:", error);
    return NextResponse.json(
      { error: "Impossible de mettre à jour le moyen de retrait." },
      { status: 500 }
    );
  }
}
