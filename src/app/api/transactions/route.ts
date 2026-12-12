import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or, gte, lte, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { TRANSACTION_TYPE_META } from "@/lib/format";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set([
  "deposit",
  "investment",
  "daily_yield",
  "withdrawal",
  "capital_return",
  "referral_bonus",
]);

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type")?.trim() ?? "";
    const q = searchParams.get("q")?.trim() ?? "";
    const from = searchParams.get("from")?.trim() ?? "";
    const to = searchParams.get("to")?.trim() ?? "";
    const format = searchParams.get("format")?.trim() ?? "json";

    const conditions: SQL[] = [eq(transactions.userId, user.id)];

    if (type && type !== "all" && ALLOWED_TYPES.has(type)) {
      conditions.push(eq(transactions.type, type));
    }

    if (q) {
      const pattern = `%${q}%`;
      const searchCond = or(
        ilike(transactions.reference, pattern),
        ilike(transactions.description, pattern),
        ilike(transactions.methodLabel, pattern)
      );
      if (searchCond) conditions.push(searchCond);
    }

    if (from) {
      const fromDate = new Date(from);
      if (!Number.isNaN(fromDate.getTime())) {
        conditions.push(gte(transactions.createdAt, fromDate));
      }
    }

    if (to) {
      const toDate = new Date(to);
      if (!Number.isNaN(toDate.getTime())) {
        toDate.setUTCHours(23, 59, 59, 999);
        conditions.push(lte(transactions.createdAt, toDate));
      }
    }

    const rows = await db
      .select()
      .from(transactions)
      .where(and(...conditions))
      .orderBy(desc(transactions.createdAt))
      .limit(500);

    if (format === "csv") {
      const header = [
        "Reference",
        "Date (UTC)",
        "Type",
        "Direction",
        "Montant (FCFA)",
        "Statut",
        "Methode",
        "Description",
      ].join(";");

      const lines = rows.map((row) => {
        const fcfa = String(Math.round(Number(row.amountCents) / 100));
        const signed = row.direction === "credit" ? `+${fcfa}` : `-${fcfa}`;
        const label = TRANSACTION_TYPE_META[row.type]?.label ?? row.type;
        return [
          escapeCsvCell(row.reference),
          escapeCsvCell(new Date(row.createdAt).toISOString()),
          escapeCsvCell(label),
          escapeCsvCell(row.direction === "credit" ? "Crédit" : "Débit"),
          escapeCsvCell(signed),
          escapeCsvCell(row.status === "completed" ? "Exécuté" : row.status),
          escapeCsvCell(row.methodLabel),
          escapeCsvCell(row.description),
        ].join(";");
      });

      const csv = "\uFEFF" + [header, ...lines].join("\r\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="fluxjour-historique.csv"`,
        },
      });
    }

    const totals = rows.reduce(
      (acc, r) => {
        const val = Number(r.amountCents);
        if (r.type === "daily_yield") acc.yieldCents += val;
        if (r.type === "withdrawal") acc.withdrawalCents += val;
        if (r.type === "deposit") acc.depositCents += val;
        if (r.type === "investment") acc.investedCents += val;
        return acc;
      },
      { yieldCents: 0, withdrawalCents: 0, depositCents: 0, investedCents: 0 }
    );

    return NextResponse.json({
      transactions: rows.map((r) => ({
        id: r.id,
        investmentId: r.investmentId,
        reference: r.reference,
        type: r.type,
        direction: r.direction === "credit" ? "credit" : "debit",
        amountCents: Number(r.amountCents),
        status: r.status,
        methodLabel: r.methodLabel,
        description: r.description,
        createdAt: new Date(r.createdAt).toISOString(),
      })),
      count: rows.length,
      totals,
    });
  } catch (error) {
    console.error("Transactions GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger l'historique des transactions." },
      { status: 500 }
    );
  }
}
