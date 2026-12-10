import { NextResponse } from "next/server";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { generateTxReference } from "@/lib/yield";
import { formatCurrency } from "@/lib/format";
import { safeEvaluateBadges } from "@/lib/badges";

const depositSchema = z.object({
  amountFcfa: z
    .number({ message: "Veuillez indiquer un montant valide en FCFA." })
    .finite()
    .min(1_000, "Le montant minimum de dépôt est de 1 000 FCFA.")
    .max(50_000_000, "Le montant maximum par dépôt est de 50 000 000 FCFA."),
  method: z.enum(["wave", "mobile_money", "sepa", "card"]).default("mobile_money"),
  note: z.string().trim().max(80).optional(),
});

const METHOD_LABELS: Record<"wave" | "mobile_money" | "sepa" | "card", string> = {
  wave: "Wave Money (Démo)",
  mobile_money: "Mobile Money instantané (Démo)",
  sepa: "Virement bancaire instantané (Démo)",
  card: "Carte bancaire Visa / Mastercard (Démo)",
};

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const rawAmount = body?.amountFcfa ?? body?.amountEur;
    const parsed = depositSchema.safeParse({
      ...body,
      amountFcfa:
        typeof rawAmount === "string"
          ? Number(rawAmount.replace(/\s+/g, "").replace(",", "."))
          : rawAmount,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Montant de dépôt invalide." },
        { status: 400 }
      );
    }

    const amountCents = Math.round(parsed.data.amountFcfa) * 100;
    if (amountCents < 100_000) {
      return NextResponse.json(
        { error: "Le montant minimum de dépôt est de 1 000 FCFA." },
        { status: 400 }
      );
    }

    const methodLabel = METHOD_LABELS[parsed.data.method];
    const description = parsed.data.note
      ? `Dépôt simulé — ${parsed.data.note}`
      : "Alimentation instantanée du portefeuille FCFA";

    const result = await db.transaction(async (tx) => {
      const [updatedUser] = await tx
        .update(users)
        .set({
          availableBalanceCents: sql`${users.availableBalanceCents} + ${amountCents}`,
        })
        .where(eq(users.id, user.id))
        .returning({ availableBalanceCents: users.availableBalanceCents });

      const [createdTx] = await tx
        .insert(transactions)
        .values({
          userId: user.id,
          reference: generateTxReference("DEP"),
          type: "deposit",
          direction: "credit",
          amountCents,
          status: "completed",
          methodLabel,
          description,
        })
        .returning();

      return {
        availableBalanceCents: Number(updatedUser.availableBalanceCents),
        transaction: createdTx,
      };
    });

    await safeEvaluateBadges(user.id);

    return NextResponse.json(
      {
        ...result,
        message:
          parsed.data.method === "wave"
            ? `Simulation Wave Money : ${formatCurrency(amountCents)} crédités sur votre portefeuille. Aucun paiement réel n'a été effectué.`
            : `${formatCurrency(amountCents)} crédités sur votre portefeuille disponible.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Deposit POST error:", error);
    return NextResponse.json(
      { error: "Impossible de traiter le dépôt pour le moment." },
      { status: 500 }
    );
  }
}
