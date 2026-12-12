import { NextResponse } from "next/server";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { getAdminApiUser } from "@/lib/admin";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const MAX_EXPORT_ROWS = 50_000;
const TRANSACTION_TYPES = [
  "deposit",
  "investment",
  "daily_yield",
  "withdrawal",
  "capital_return",
] as const;
const transactionQuerySchema = z.object({
  q: z.string().trim().max(100).default(""),
  type: z.enum(["all", ...TRANSACTION_TYPES]).default("all"),
  status: z.enum(["all", "completed", "pending", "failed"]).default("all"),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  format: z.enum(["json", "csv"]).default("json"),
});

function csvCell(value: string | number): string {
  const raw = String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function GET(request: Request) {
  try {
    const admin = await getAdminApiUser();
    if (!admin) {
      return NextResponse.json(
        { error: "Accès administrateur requis." },
        { status: 403 }
      );
    }

    const searchParams = new URL(request.url).searchParams;
    const parsed = transactionQuerySchema.safeParse({
      q: searchParams.get("q") ?? "",
      type: searchParams.get("type") ?? "all",
      status: searchParams.get("status") ?? "all",
      page: searchParams.get("page") ?? "1",
      format: searchParams.get("format") ?? "json",
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Filtres de transaction invalides." },
        { status: 400 }
      );
    }

    const query = parsed.data;
    const filters: SQL[] = [];
    if (query.type !== "all") filters.push(eq(transactions.type, query.type));
    if (query.status !== "all") filters.push(eq(transactions.status, query.status));
    if (query.q) {
      const pattern = `%${escapeLike(query.q)}%`;
      const matchingTransaction = or(
        ilike(transactions.reference, pattern),
        ilike(transactions.description, pattern),
        ilike(transactions.methodLabel, pattern),
        ilike(users.fullName, pattern),
        ilike(users.email, pattern)
      );
      if (matchingTransaction) filters.push(matchingTransaction);
    }
    const where = filters.length ? and(...filters) : undefined;

    const rows = await db
      .select({
        id: transactions.id,
        reference: transactions.reference,
        userName: users.fullName,
        userEmail: users.email,
        type: transactions.type,
        direction: transactions.direction,
        amountCents: transactions.amountCents,
        status: transactions.status,
        methodLabel: transactions.methodLabel,
        description: transactions.description,
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .innerJoin(users, eq(transactions.userId, users.id))
      .where(where)
      .orderBy(desc(transactions.createdAt))
      .limit(query.format === "csv" ? MAX_EXPORT_ROWS + 1 : PAGE_SIZE)
      .offset(query.format === "csv" ? 0 : (query.page - 1) * PAGE_SIZE);

    if (query.format === "csv") {
      if (rows.length > MAX_EXPORT_ROWS) {
        return NextResponse.json(
          { error: "Limitez l’export avec une recherche ou un filtre." },
          { status: 413 }
        );
      }

      const lines = [
        [
          "Référence",
          "Date",
          "Nom",
          "E-mail",
          "Type",
          "Sens",
          "Montant (FCFA)",
          "Statut",
          "Moyen",
          "Description",
        ]
          .map(csvCell)
          .join(";"),
        ...rows.map((row) =>
          [
            row.reference,
            row.createdAt.toISOString(),
            row.userName,
            row.userEmail,
            row.type,
            row.direction,
            Math.round(Number(row.amountCents) / 100),
            row.status,
            row.methodLabel,
            row.description,
          ]
            .map(csvCell)
            .join(";")
        ),
      ];

      return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="fluxjour-transactions.csv"',
        },
      });
    }

    const [totalRows] = await db
      .select({ value: count() })
      .from(transactions)
      .innerJoin(users, eq(transactions.userId, users.id))
      .where(where);

    return NextResponse.json({
      transactions: rows.map((row) => ({
        ...row,
        amountCents: Number(row.amountCents),
        createdAt: row.createdAt.toISOString(),
      })),
      total: totalRows?.value ?? 0,
      page: query.page,
      pageSize: PAGE_SIZE,
    });
  } catch (error) {
    console.error("Admin transactions GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger les transactions." },
      { status: 500 }
    );
  }
}
