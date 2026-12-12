import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getUserDashboardData } from "@/lib/portfolio";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WalletClient } from "@/components/wallet-client";

export const dynamic = "force-dynamic";

export default async function WalletPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const data = await getUserDashboardData(user);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <SiteHeader user={user} />
      <main className="flex-1">
        <WalletClient initialData={data} />
      </main>
      <SiteFooter />
    </div>
  );
}
