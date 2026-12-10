import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { investments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const updated = await db
      .update(investments)
      .set({
        lastClaimedAt: sql`${investments.lastClaimedAt} - interval '24 hours'`,
        startedAt: sql`${investments.startedAt} - interval '24 hours'`,
      })
      .where(and(eq(investments.userId, user.id), eq(investments.status, "active")))
      .returning({ id: investments.id });

    if (updated.length === 0) {
      return NextResponse.json(
        {
          error: "Vous n'avez aucun investissement actif à faire avancer.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      updatedCount: updated.length,
      message: `Simulation +24h appliquée à ${updated.length} plan${updated.length > 1 ? "s" : ""} actif${updated.length > 1 ? "s" : ""}. Vos gains quotidiens sont maintenant prêts à être retirés.`,
    });
  } catch (error) {
    console.error("Simulate day POST error:", error);
    return NextResponse.json(
      { error: "Impossible de simuler le passage de 24h." },
      { status: 500 }
    );
  }
}
