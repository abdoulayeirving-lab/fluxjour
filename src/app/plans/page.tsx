import { getCurrentUser } from "@/lib/auth";
import { getPlans } from "@/lib/portfolio";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PlansClient } from "@/components/plans-client";

export const dynamic = "force-dynamic";

export default async function PlansPage() {
  const [user, plans] = await Promise.all([getCurrentUser(), getPlans()]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <SiteHeader user={user} />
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
