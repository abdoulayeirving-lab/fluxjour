import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { getUserDashboardData } from "@/lib/portfolio";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { DashboardClient } from "@/components/dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const data = await getUserDashboardData(user);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={isAdminUser(user)} />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
              Chargement de votre portefeuille...
            </div>
          }
        >
          <DashboardClient initialData={data} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
