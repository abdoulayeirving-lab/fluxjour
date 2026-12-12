import { NextResponse } from "next/server";
import { and, count, desc, eq, ilike, ne, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { getAdminApiUser, isAdminEmail, isAdminUser } from "@/lib/admin";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
const MAX_EXPORT_ROWS = 50_000;
const userQuerySchema = z.object({
  q: z.string().trim().max(100).default(""),
  status: z.enum(["all", "active", "suspended", "deleted"]).default("all"),
  role: z.enum(["all", "admin", "user", "demo"]).default("all"),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  format: z.enum(["json", "csv"]).default("json"),
});
const userUpdateSchema = z
  .object({
    userId: z.string().uuid(),
    role: z.enum(["admin", "user", "demo"]).optional(),
    status: z.enum(["active", "suspended"]).optional(),
  })
  .strict()
  .refine((value) => value.role !== undefined || value.status !== undefined);
const userDeleteSchema = z.object({ userId: z.string().uuid() }).strict();

function csvCell(value: string | number): string {
  const raw = String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function parseQuery(searchParams: URLSearchParams) {
  return userQuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
    status: searchParams.get("status") ?? "all",
    role: searchParams.get("role") ?? "all",
    page: searchParams.get("page") ?? "1",
    format: searchParams.get("format") ?? "json",
  });
}

function filtersFor(query: z.infer<typeof userQuerySchema>): SQL[] {
  const filters: SQL[] = [];
  if (query.q) {
    const pattern = `%${escapeLike(query.q)}%`;
    const matchingUser = or(
      ilike(users.fullName, pattern),
      ilike(users.email, pattern)
    );
    if (matchingUser) filters.push(matchingUser);
  }
  if (query.status !== "all") filters.push(eq(users.status, query.status));
  if (query.role !== "all") filters.push(eq(users.role, query.role));
  return filters;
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

    const parsedQuery = parseQuery(new URL(request.url).searchParams);
    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: "Filtres utilisateurs invalides." },
        { status: 400 }
      );
    }

    const query = parsedQuery.data;
    const filters = filtersFor(query);
    const where = filters.length ? and(...filters) : undefined;

    if (query.format === "csv") {
      const rows = await db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          role: users.role,
          status: users.status,
          balanceCents: users.availableBalanceCents,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(where)
        .orderBy(desc(users.createdAt))
        .limit(MAX_EXPORT_ROWS + 1);

      if (rows.length > MAX_EXPORT_ROWS) {
        return NextResponse.json(
          { error: "Limitez l’export avec une recherche ou un filtre." },
          { status: 413 }
        );
      }

      const lines = [
        ["ID", "Nom", "E-mail", "Rôle", "Statut", "Solde (FCFA)", "Créé le"]
          .map(csvCell)
          .join(";"),
        ...rows.map((row) =>
          [
            row.id,
            row.fullName,
            row.email,
            row.role,
            row.status,
            Math.round(Number(row.balanceCents) / 100),
            row.createdAt.toISOString(),
          ]
            .map(csvCell)
            .join(";")
        ),
      ];

      return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="fluxjour-utilisateurs.csv"',
        },
      });
    }

    const [totalRows, userRows] = await Promise.all([
      db.select({ value: count() }).from(users).where(where),
      db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          role: users.role,
          status: users.status,
          balanceCents: users.availableBalanceCents,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(where)
        .orderBy(desc(users.createdAt))
        .limit(PAGE_SIZE)
        .offset((query.page - 1) * PAGE_SIZE),
    ]);

    return NextResponse.json({
      users: userRows.map((user) => ({
        ...user,
        balanceCents: Number(user.balanceCents),
        createdAt: user.createdAt.toISOString(),
        isAdmin: isAdminUser(user),
        isConfiguredAdmin: isAdminEmail(user.email),
      })),
      total: totalRows[0]?.value ?? 0,
      page: query.page,
      pageSize: PAGE_SIZE,
    });
  } catch (error) {
    console.error("Admin users GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger les utilisateurs." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await getAdminApiUser();
    if (!admin) {
      return NextResponse.json(
        { error: "Accès administrateur requis." },
        { status: 403 }
      );
    }

    const origin = request.headers.get("origin");
    if (origin && new URL(origin).origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Origine de requête invalide." }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
    }

    const parsed = userUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Modification utilisateur invalide." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const [target] = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        role: users.role,
        status: users.status,
        balanceCents: users.availableBalanceCents,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, input.userId))
      .limit(1);

    if (!target) {
      return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    }
    if (target.status === "deleted") {
      return NextResponse.json(
        { error: "Ce compte a été anonymisé et ne peut plus être modifié." },
        { status: 409 }
      );
    }
    if (input.role === "admin" && !isAdminEmail(target.email)) {
      return NextResponse.json(
        { error: "L’accès administrateur est réservé au compte propriétaire configuré." },
        { status: 409 }
      );
    }

    const nextRole = input.role ?? target.role;
    const nextStatus = input.status ?? target.status;
    const selfChange = target.id === admin.id;
    if (selfChange && (nextRole !== "admin" || nextStatus !== "active")) {
      return NextResponse.json(
        { error: "Vous ne pouvez pas retirer vos propres accès administrateur." },
        { status: 400 }
      );
    }

    const updatedUser = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(users)
        .set({ role: nextRole, status: nextStatus })
        .where(and(eq(users.id, target.id), ne(users.status, "deleted")))
        .returning({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          role: users.role,
          status: users.status,
          balanceCents: users.availableBalanceCents,
          createdAt: users.createdAt,
        });

      if (!updated) return null;
      if (nextStatus === "suspended") {
        await tx.delete(sessions).where(eq(sessions.userId, target.id));
      }
      return updated;
    });

    if (!updatedUser) {
      return NextResponse.json(
        { error: "Ce compte a été anonymisé et ne peut plus être modifié." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      user: {
        ...updatedUser,
        balanceCents: Number(updatedUser.balanceCents),
        createdAt: updatedUser.createdAt.toISOString(),
        isAdmin: isAdminUser(updatedUser),
        isConfiguredAdmin: isAdminEmail(updatedUser.email),
      },
    });
  } catch (error) {
    console.error("Admin users PATCH error:", error);
    return NextResponse.json(
      { error: "Impossible de modifier cet utilisateur." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getAdminApiUser();
    if (!admin) {
      return NextResponse.json(
        { error: "Accès administrateur requis." },
        { status: 403 }
      );
    }

    const origin = request.headers.get("origin");
    if (origin && new URL(origin).origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Origine de requête invalide." }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
    }

    const parsed = userDeleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Suppression utilisateur invalide." },
        { status: 400 }
      );
    }

    const result = await db.transaction(async (tx) => {
      const [target] = await tx
        .select({
          id: users.id,
          email: users.email,
          role: users.role,
          status: users.status,
        })
        .from(users)
        .where(eq(users.id, parsed.data.userId))
        .for("update")
        .limit(1);

      if (!target) return { kind: "not_found" as const };
      if (target.id === admin.id) return { kind: "self" as const };
      if (isAdminUser(target)) return { kind: "admin" as const };
      if (target.status === "deleted") return { kind: "deleted" as const };

      const [updated] = await tx
        .update(users)
        .set({
          fullName: "Compte anonymisé",
          email: `deleted-${target.id}@deleted.invalid`,
          passwordHash: "",
          role: "user",
          status: "deleted",
          defaultPayoutLabel: "Données supprimées",
          defaultPayoutValue: "",
        })
        .where(eq(users.id, target.id))
        .returning({ id: users.id });

      if (!updated) throw new Error("User anonymization did not return a row");
      await tx.delete(sessions).where(eq(sessions.userId, target.id));
      return { kind: "success" as const, userId: target.id };
    });

    if (result.kind !== "success") {
      const errorResponses = {
        not_found: { error: "Utilisateur introuvable.", status: 404 },
        self: { error: "Vous ne pouvez pas anonymiser votre propre compte.", status: 400 },
        admin: {
          error: "Retirez d’abord les droits administrateur de ce compte.",
          status: 409,
        },
        deleted: { error: "Ce compte a déjà été anonymisé.", status: 409 },
      } as const;
      const response = errorResponses[result.kind];
      return NextResponse.json(
        { error: response.error },
        { status: response.status }
      );
    }

    return NextResponse.json({ userId: result.userId, status: "deleted" });
  } catch (error) {
    console.error("Admin users DELETE error:", error);
    return NextResponse.json(
      { error: "Impossible d’anonymiser cet utilisateur." },
      { status: 500 }
    );
  }
}
