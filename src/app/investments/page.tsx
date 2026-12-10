import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { getUserDashboardData } from "@/lib/portfolio";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { InvestmentsClient } from "@/components/investments-client";

export const dynamic = "force-dynamic";

export default async function InvestmentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const data = await getUserDashboardData(user);
  const payoutPrefix =
    user.defaultPayoutType === "wave"
      ? "Wave Money (Démo)"
      : user.defaultPayoutType === "mobile_money"
        ? "Mobile Money"
        : user.defaultPayoutType === "card"
          ? "Carte"
          : "Banque";
  const defaultDestination =
    user.defaultPayoutValue && user.defaultPayoutValue !== "Non renseigné"
      ? `${payoutPrefix} • ${user.defaultPayoutValue}`
      : "Mobile Money principal";

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={isAdminUser(user)} />
      <main className="flex-1">
        <InvestmentsClient
          investments={data.investments}
          defaultDestination={defaultDestination}
          summary={{
            activeInvestedCents: data.summary.activeInvestedCents,
            activeInvestmentsCount: data.summary.activeInvestmentsCount,
            dailyRunRateCents: data.summary.dailyRunRateCents,
            claimableNowCents: data.summary.claimableNowCents,
            claimableCount: data.summary.claimableCount,
            totalYieldEarnedCents: data.summary.totalYieldEarnedCents,
          }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
