import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WithdrawalsClient } from "@/components/withdrawals-client";

export const dynamic = "force-dynamic";

export default async function WithdrawalsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={isAdminUser(user)} />
      <main className="flex-1">
        <WithdrawalsClient />
      </main>
      <SiteFooter />
    </div>
  );
}
