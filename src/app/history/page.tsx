import { Suspense } from "react";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import type { SerializedTransaction } from "@/lib/portfolio";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HistoryClient } from "@/components/history-client";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const rows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, user.id))
    .orderBy(desc(transactions.createdAt))
    .limit(500);

  const initialTransactions: SerializedTransaction[] = rows.map((r) => ({
    id: r.id,
    investmentId: r.investmentId,
    reference: r.reference,
    type: r.type,
    direction: r.direction === "credit" ? "credit" : "debit",
    amountCents: Number(r.amountCents),
    status: r.status,
    methodLabel: r.methodLabel,
    description: r.description,
    createdAt: new Date(r.createdAt).toISOString(),
  }));

  const initialTotals = rows.reduce(
    (acc, r) => {
      const val = Number(r.amountCents);
      if (r.type === "daily_yield") acc.yieldCents += val;
      if (r.type === "withdrawal") acc.withdrawalCents += val;
      if (r.type === "deposit") acc.depositCents += val;
      if (r.type === "investment") acc.investedCents += val;
      return acc;
    },
    { yieldCents: 0, withdrawalCents: 0, depositCents: 0, investedCents: 0 }
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={isAdminUser(user)} />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
              Chargement de l&apos;historique...
            </div>
          }
        >
          <HistoryClient
            initialTransactions={initialTransactions}
            initialTotals={initialTotals}
          />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
