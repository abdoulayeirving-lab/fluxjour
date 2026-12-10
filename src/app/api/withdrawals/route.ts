import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { generateTxReference } from "@/lib/yield";
import { formatCurrency } from "@/lib/format";
import { getUserWithdrawnTodayCents } from "@/lib/portfolio";
import { getWithdrawalsForUser } from "@/lib/withdrawals";
import { safeEvaluateBadges } from "@/lib/badges";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const { withdrawals, summary } = await getWithdrawalsForUser(user.id);
    return NextResponse.json({ withdrawals, summary });
  } catch (error) {
    console.error("Withdrawals GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger les retraits." },
      { status: 500 }
    );
  }
}

const withdrawSchema = z.object({
  amountFcfa: z
    .number({ message: "Veuillez saisir un montant valide en FCFA." })
    .finite()
    .min(500, "Le montant minimum de retrait est de 500 FCFA.")
    .max(50_000_000, "Montant maximum par retrait : 50 000 000 FCFA."),
  methodType: z.enum(["wave", "mobile_money", "sepa", "card"]).default("mobile_money"),
  destination: z
    .string()
    .trim()
    .min(5, "Veuillez renseigner une destination de retrait valide.")
    .max(64, "La destination est trop longue."),
  recipientName: z.string().trim().max(80).optional(),
});

const METHOD_PREFIX: Record<"wave" | "mobile_money" | "sepa" | "card", string> = {
  wave: "Wave Money (Démo)",
  mobile_money: "Mobile Money",
  sepa: "Banque",
  card: "Carte",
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
    const parsed = withdrawSchema.safeParse({
      ...body,
      amountFcfa:
        typeof rawAmount === "string"
          ? Number(rawAmount.replace(/\s+/g, "").replace(",", "."))
          : rawAmount,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Paramètres de retrait invalides." },
        { status: 400 }
      );
    }

    const amountCents = Math.round(parsed.data.amountFcfa) * 100;
    if (amountCents < 50_000) {
      return NextResponse.json(
        { error: "Le montant minimum de retrait est de 500 FCFA." },
        { status: 400 }
      );
    }

    const withdrawnToday = await getUserWithdrawnTodayCents(user.id);
    const limitCents = Number(user.dailyWithdrawalLimitCents);

    if (withdrawnToday + amountCents > limitCents) {
      const remaining = Math.max(0, limitCents - withdrawnToday);
      return NextResponse.json(
        {
          error: `Plafond quotidien dépassé. Il vous reste ${formatCurrency(remaining)} retirables aujourd'hui.`,
        },
        { status: 400 }
      );
    }

    const maskedDest =
      parsed.data.destination.length > 16
        ? `${parsed.data.destination.slice(0, 4)} •••• ${parsed.data.destination.slice(-4)}`
        : parsed.data.destination;

    const methodLabel = `${METHOD_PREFIX[parsed.data.methodType]} • ${maskedDest}`;
    const description =
      parsed.data.methodType === "wave"
        ? "Retrait Wave Money simulé ; aucun transfert réel n'a été effectué."
        : parsed.data.recipientName
          ? `Retrait instantané vers ${parsed.data.recipientName} (0 FCFA frais)`
          : `Retrait quotidien instantané (0 FCFA frais)`;

    const now = new Date();

    const result = await db.transaction(async (tx) => {
      const [debitedUser] = await tx
        .update(users)
        .set({
          availableBalanceCents: sql`${users.availableBalanceCents} - ${amountCents}`,
        })
        .where(
          and(
            eq(users.id, user.id),
            gte(users.availableBalanceCents, amountCents)
          )
        )
        .returning({ availableBalanceCents: users.availableBalanceCents });

      if (!debitedUser) {
        return { error: "INSUFFICIENT_BALANCE" as const };
      }

      const [createdTx] = await tx
        .insert(transactions)
        .values({
          userId: user.id,
          reference: generateTxReference("WDR"),
          type: "withdrawal",
          direction: "debit",
          amountCents,
          status: "completed",
          methodLabel,
          description,
          metadata: {
            channel: parsed.data.methodType,
            source: "external",
            destinationMasked: maskedDest,
            recipientName: parsed.data.recipientName ?? null,
            feesCents: 0,
            requestedAt: now.toISOString(),
            processedAt: now.toISOString(),
          },
          createdAt: now,
        })
        .returning();

      return {
        availableBalanceCents: Number(debitedUser.availableBalanceCents),
        transaction: createdTx,
      };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: "Solde disponible insuffisant pour ce retrait." },
        { status: 400 }
      );
    }

    await safeEvaluateBadges(user.id);

    return NextResponse.json(
      {
        ...result,
        message:
          parsed.data.methodType === "wave"
            ? `Simulation Wave Money : ${formatCurrency(amountCents)} enregistrés vers ${methodLabel}. Aucun transfert réel n'a été effectué.`
            : `Retrait de ${formatCurrency(amountCents)} exécuté sans frais vers ${methodLabel}.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Withdrawal POST error:", error);
    return NextResponse.json(
      { error: "Impossible de traiter le retrait pour le moment." },
      { status: 500 }
    );
  }
}
