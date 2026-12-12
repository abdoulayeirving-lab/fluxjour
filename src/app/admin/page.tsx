import { and, count, desc, eq, sql } from "drizzle-orm";
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  CircleDollarSign,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { AdminWorkspace } from "@/components/admin-workspace";
import { db } from "@/db";
import { investmentPlans, investments, transactions, users } from "@/db/schema";
import { isAdminUser, requireAdmin } from "@/lib/admin";
import { formatCurrency } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireAdmin();
  const [
    [totalUsers, activeUsers, suspendedUsers, deletedUsers],
    activeInvestments,
    [balanceTotal, withdrawalTotal, pendingWithdrawals],
    recentInvestments,
  ] = await Promise.all([
    Promise.all([
      db.select({ value: count() }).from(users),
      db.select({ value: count() }).from(users).where(eq(users.status, "active")),
      db.select({ value: count() }).from(users).where(eq(users.status, "suspended")),
      db.select({ value: count() }).from(users).where(eq(users.status, "deleted")),
    ]),
    db
      .select({ value: count() })
      .from(investments)
      .where(eq(investments.status, "active")),
    Promise.all([
      db
        .select({ value: sql<number>`coalesce(sum(${users.availableBalanceCents}), 0)` })
        .from(users),
      db
        .select({ value: sql<number>`coalesce(sum(${transactions.amountCents}), 0)` })
        .from(transactions)
        .where(
          and(
            eq(transactions.type, "withdrawal"),
            eq(transactions.status, "completed")
          )
        ),
      db
        .select({ value: count() })
        .from(transactions)
        .where(
          and(
            eq(transactions.type, "withdrawal"),
            eq(transactions.status, "pending")
          )
        ),
    ]),
    db
      .select({
        id: investments.id,
        userName: users.fullName,
        userEmail: users.email,
        planName: investmentPlans.name,
        amountCents: investments.amountCents,
        status: investments.status,
        daysClaimed: investments.daysClaimed,
        durationDays: investments.durationDays,
        startedAt: investments.startedAt,
      })
      .from(investments)
      .innerJoin(users, eq(investments.userId, users.id))
      .innerJoin(investmentPlans, eq(investments.planId, investmentPlans.id))
      .orderBy(desc(investments.startedAt))
      .limit(8),
  ]);

  const activeUserCount = Number(activeUsers[0]?.value ?? 0);
  const suspendedUserCount = Number(suspendedUsers[0]?.value ?? 0);
  const deletedUserCount = Number(deletedUsers[0]?.value ?? 0);
  const stats = [
    {
      label: "Comptes",
      value: Number(totalUsers[0]?.value ?? 0).toLocaleString("fr-FR"),
      note: `${activeUserCount} actif${activeUserCount === 1 ? "" : "s"} · ${suspendedUserCount} suspendu${suspendedUserCount === 1 ? "" : "s"} · ${deletedUserCount} anonymisé${deletedUserCount === 1 ? "" : "s"}`,
      icon: Users,
      tone: "text-sky-800 bg-sky-50",
    },
    {
      label: "Investissements actifs",
      value: Number(activeInvestments[0]?.value ?? 0).toLocaleString("fr-FR"),
      note: "Plans en cours",
      icon: Activity,
      tone: "text-emerald-800 bg-emerald-50",
    },
    {
      label: "Soldes disponibles",
      value: formatCurrency(Number(balanceTotal[0]?.value ?? 0)),
      note: "Soldes simulés (FCFA)",
      icon: CircleDollarSign,
      tone: "text-violet-800 bg-violet-50",
    },
    {
      label: "Retraits enregistrés",
      value: formatCurrency(Number(withdrawalTotal[0]?.value ?? 0)),
      note: `${Number(pendingWithdrawals[0]?.value ?? 0)} en attente`,
      icon: ArrowUpRight,
      tone: "text-amber-800 bg-amber-50",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F8F6] pb-20 md:pb-0">
      <SiteHeader user={admin} isAdmin={isAdminUser(admin)} />
      <main className="mx-auto max-w-7xl space-y-6 px-3.5 py-5 sm:px-6 sm:py-8 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-[11px] font-semibold text-emerald-900">
              <ShieldCheck className="h-3.5 w-3.5" />
              Administration FluxJour
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Centre de contrôle
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Comptes, investissements et mouvements financiers du site.
            </p>
          </div>
          <p className="text-xs text-slate-500">
            Connecté en tant que <span className="font-semibold text-slate-800">{admin.email}</span>
          </p>
        </header>

        <nav
          aria-label="Sections du centre de contrôle"
          className="-mx-3.5 sticky top-14 z-30 flex gap-1 overflow-x-auto border-y border-slate-200 bg-[#F5F8F6]/95 px-3.5 py-2 backdrop-blur-md no-scrollbar sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 md:top-16"
        >
          <a
            href="#admin-overview"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-white hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <LayoutDashboard className="h-4 w-4" />
            Vue d’ensemble
          </a>
          <a
            href="#admin-users"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-white hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <Users className="h-4 w-4" />
            Utilisateurs
          </a>
          <a
            href="#admin-transactions"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-white hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <ArrowLeftRight className="h-4 w-4" />
            Transactions et retraits
          </a>
        </nav>

        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-semibold">Mode Démo.</span> Les soldes et retraits affichés sont simulés.
            Les retraits sont consultables en lecture seule; aucun paiement réel n’est envoyé.
          </p>
        </div>

        <section
          id="admin-overview"
          aria-label="Résumé FluxJour"
          className="scroll-mt-32 grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <article
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">{stat.label}</span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 truncate font-num text-lg font-extrabold text-slate-950 sm:text-xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-[11px] leading-4 text-slate-500">{stat.note}</p>
              </article>
            );
          })}
        </section>

        <section
          aria-labelledby="admin-investments-title"
          className="scroll-mt-32 overflow-hidden rounded-2xl border border-slate-200 bg-white"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6">
            <div>
              <h2 id="admin-investments-title" className="text-base font-bold text-slate-900">
                Investissements récents
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Dernières ouvertures de plan sur FluxJour
              </p>
            </div>
            <Activity className="h-5 w-5 text-emerald-700" />
          </div>
          {recentInvestments.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-500">
              Aucun investissement enregistré.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead className="text-[11px] font-semibold text-slate-500">
                  <tr className="border-b border-slate-100">
                    <th scope="col" className="px-5 py-3">Compte</th>
                    <th scope="col" className="px-4 py-3">Plan</th>
                    <th scope="col" className="px-4 py-3">Progression</th>
                    <th scope="col" className="px-5 py-3 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentInvestments.map((investment) => (
                    <tr key={investment.id}>
                      <td className="px-5 py-3">
                        <p className="text-sm font-semibold text-slate-900">{investment.userName}</p>
                        <p className="text-xs text-slate-500">{investment.userEmail}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700">{investment.planName}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        Jour {investment.daysClaimed}/{investment.durationDays} · {investment.status}
                      </td>
                      <td className="px-5 py-3 text-right font-num text-sm font-semibold text-slate-900">
                        {formatCurrency(Number(investment.amountCents), true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <AdminWorkspace currentAdminId={admin.id} />
      </main>
    </div>
  );
}
