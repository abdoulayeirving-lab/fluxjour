import Link from "next/link";
import { and, count, eq, sql } from "drizzle-orm";
import { Gift, Users } from "lucide-react";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ReferralsClient } from "@/components/referrals-client";

export const dynamic = "force-dynamic";

export default async function ReferralsPage() {
  const user = await getCurrentUser();
  const canRefer = user?.role === "user" || user?.role === "admin";
  let referralCode = "";
  let invitedCount = 0;
  let rewardedCount = 0;
  let bonusTotalCents = 0;

  if (canRefer) {
    const [[profile], [referralStats], [bonusStats]] = await Promise.all([
      db
        .select({ referralCode: users.referralCode })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1),
      db
        .select({
          invitedCount: count(),
          rewardedCount:
            sql<number>`count(*) filter (where ${users.referralRewardedAt} is not null)`.mapWith(
              Number
            ),
        })
        .from(users)
        .where(eq(users.referredByUserId, user.id)),
      db
        .select({
          bonusTotalCents:
            sql<number>`coalesce(sum(${transactions.amountCents}), 0)`.mapWith(
              Number
            ),
        })
        .from(transactions)
        .where(
          and(
            eq(transactions.userId, user.id),
            eq(transactions.type, "referral_bonus"),
            eq(transactions.direction, "credit")
          )
        ),
    ]);

    referralCode = profile?.referralCode ?? "";
    invitedCount = referralStats?.invitedCount ?? 0;
    rewardedCount = referralStats?.rewardedCount ?? 0;
    bonusTotalCents = bonusStats?.bonusTotalCents ?? 0;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <SiteHeader user={user} isAdmin={user ? isAdminUser(user) : false} />
      <main className="flex-1">
        {canRefer && referralCode ? (
          <ReferralsClient
            referralCode={referralCode}
            invitedCount={invitedCount}
            rewardedCount={rewardedCount}
            pendingCount={Math.max(0, invitedCount - rewardedCount)}
            bonusTotalCents={bonusTotalCents}
          />
        ) : (
          <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:py-24">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              {user ? (
                <Gift className="h-7 w-7" />
              ) : (
                <Users className="h-7 w-7" />
              )}
            </div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
              {user ? "Parrainage indisponible pour ce compte" : "Votre espace parrainage"}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              {user
                ? user.role === "demo"
                  ? "Le parrainage est désactivé sur le compte de démonstration."
                  : "Ce type de compte ne peut pas parrainer de nouveaux membres."
                : "Connectez-vous pour partager votre lien et suivre vos primes."}
            </p>
            <Link
              href={user ? "/dashboard" : "/login"}
              className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              {user ? "Retour au tableau de bord" : "Se connecter"}
            </Link>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
