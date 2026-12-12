import { NextResponse } from "next/server";
import { getPlans } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const plans = await getPlans();
    return NextResponse.json({ plans });
  } catch (error) {
    console.error("Plans GET error:", error);
    return NextResponse.json(
      { error: "Impossible de charger les plans d'investissement." },
      { status: 500 }
    );
  }
}
