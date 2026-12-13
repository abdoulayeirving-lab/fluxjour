import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { getPlans } from "@/lib/portfolio";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PlansClient } from "@/components/plans-client";

export const metadata: Metadata = {
  title: "Plans de démonstration en FCFA",
  description:
    "Comparez les packs fictifs FluxJour, leurs montants, leurs durées et leurs projections simulées en FCFA. Aucun investissement ni paiement réel.",
  alternates: {
    canonical: "/plans",
  },
};

export const dynamic = "force-dynamic";

export default async function PlansPage() {
  const [user, plans] = await Promise.all([getCurrentUser(), getPlans()]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={user ? isAdminUser(user) : false} />
      <main className="flex-1">
        <PlansClient
          plans={plans}
          isAuthenticated={Boolean(user)}
          initialBalanceCents={user?.availableBalanceCents ?? 0}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
