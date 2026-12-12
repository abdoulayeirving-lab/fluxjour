import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { getUserDashboardData, type DashboardData } from "@/lib/portfolio";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WalletClient } from "@/components/wallet-client";

export const dynamic = "force-dynamic";

function getDemoDashboardData(): DashboardData {
  const serverNow = new Date().toISOString();

  return {
    user: {
      id: "demo-user",
      fullName: "Camille Laurent",
      email: "camille.laurent@fluxjour.fr",
      role: "user",
      status: "active",
      availableBalanceCents: 1250000,
      dailyWithdrawalLimitCents: 500000000,
      defaultPayoutType: "wave",
      defaultPayoutLabel: "Wave Money",
      defaultPayoutValue: "Wave • +225 07 00 00 00",
      createdAt: serverNow,
    },
    summary: {
      availableBalanceCents: 1250000,
      activeInvestedCents: 250000,
      totalPortfolioCents: 1500000,
      dailyRunRateCents: 67000,
      claimableNowCents: 67000,
      claimableCount: 2,
      totalYieldEarnedCents: 134000,
      totalWithdrawnExternalCents: 450000,
      withdrawnTodayCents: 0,
      remainingDailyLimitCents: 500000000,
      dailyWithdrawalLimitCents: 500000000,
      activeInvestmentsCount: 2,
      nextClaimAt: null,
    },
    investments: [],
    recentTransactions: [],
    chartSeries14d: [],
    chartSeries30d: [],
    plans: [],
    dailyActivity: {
      dateKey: serverNow.slice(0, 10),
      claimedCents: 0,
      claimedCount: 0,
      claimedInvestmentCount: 0,
      withdrawalCents: 0,
      withdrawalCount: 0,
      investedCents: 0,
      investmentCount: 0,
      depositCents: 0,
      depositCount: 0,
      capitalReturnCents: 0,
      capitalReturnCount: 0,
      totalOperations: 0,
      activeInvestmentsCount: 2,
      claimableCount: 2,
      claimableCents: 67000,
      renewalTargetCount: 2,
      progressPercent: 0,
    },
    serverNow,
    hasPendingTransactions: false,
    nextLesson: {
      slug: "lire-son-historique-en-2-minutes",
      title: "Lire son historique en 2 minutes",
      readingMinutes: 2,
    },
  };
}

export default async function WalletPage() {
  const user = await getCurrentUser();
  const data = user ? await getUserDashboardData(user) : getDemoDashboardData();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={user ? isAdminUser(user) : false} />
      <main className="flex-1">
        <WalletClient initialData={data} />
      </main>
      <SiteFooter />
    </div>
  );
}
