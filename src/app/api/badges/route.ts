import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserBadges } from "@/lib/badges";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      // Catalogue visible pour les visiteurs, sans progression
      const { BADGE_CATALOG } = await import("@/lib/badges");
      return NextResponse.json({
        badges: BADGE_CATALOG.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          icon: b.icon,
          category: b.category,
          requirement: b.requirement,
          earned: false,
          earnedAt: null,
          progress: null,
        })),
        earnedCount: 0,
        totalCount: BADGE_CATALOG.length,
        authenticated: false,
      });
    }

    const result = await getUserBadges(user.id);
    return NextResponse.json({ ...result, authenticated: true });
  } catch (error) {
    console.error("Badges GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger vos badges." },
      { status: 500 }
    );
  }
}
