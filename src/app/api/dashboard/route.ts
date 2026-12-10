import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserDashboardData } from "@/lib/portfolio";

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

    const data = await getUserDashboardData(user);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Dashboard GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger le tableau de bord." },
      { status: 500 }
    );
  }
}
