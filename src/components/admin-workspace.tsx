"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { formatCurrency, formatDateTimeFR } from "@/lib/format";

type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: "active" | "suspended" | "deleted";
  balanceCents: number;
  createdAt: string;
  isAdmin: boolean;
  isConfiguredAdmin: boolean;
};

type AdminTransaction = {
  id: string;
  reference: string;
  userName: string;
  userEmail: string;
  type: string;
  direction: string;
  amountCents: number;
  status: string;
  methodLabel: string;
  description: string;
  createdAt: string;
};

type UsersResponse = {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
};

type TransactionsResponse = {
  transactions: AdminTransaction[];
  total: number;
  page: number;
  pageSize: number;
};

type UserFilters = {
  q: string;
  status: string;
  role: string;
  page: number;
  format?: string;
};

type TransactionFilters = {
  q: string;
  type: string;
  status: string;
  page: number;
  format?: string;
};

function queryString(filters: UserFilters | TransactionFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value !== "all" && value !== undefined) {
      params.set(key, String(value));
    }
  }
  return params.toString();
}

async function responseError(response: Response): Promise<string> {
  const payload: unknown = await response.json().catch(() => null);
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return "La requête n’a pas abouti. Réessayez.";
}

function paginationLabel(page: number, pageSize: number, total: number): string {
  if (total === 0) return "0 résultat";
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return `${first}–${last} sur ${total}`;
}

function StatusBadge({ status }: { status: string }) {
  const isCompleted = status === "completed" || status === "active";
  const label =
    status === "completed"
      ? "Exécutée"
      : status === "active"
        ? "Actif"
        : status === "suspended"
          ? "Suspendu"
            : status === "deleted"
              ? "Anonymisé"
          : status === "pending"
            ? "En attente"
            : status === "failed"
              ? "Échouée"
              : status;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        isCompleted
          ? "bg-emerald-50 text-emerald-800"
          : status === "pending"
            ? "bg-amber-50 text-amber-800"
            : "bg-slate-100 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
}

export function AdminWorkspace({ currentAdminId }: { currentAdminId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userQuery, setUserQuery] = useState("");
  const [userRole, setUserRole] = useState("all");
  const [userStatus, setUserStatus] = useState("all");
  const [userLoading, setUserLoading] = useState(true);
  const [userError, setUserError] = useState("");
  const [userMessage, setUserMessage] = useState("");
  const [userActionId, setUserActionId] = useState("");
  const [userRefresh, setUserRefresh] = useState(0);

  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [transactionTotal, setTransactionTotal] = useState(0);
  const [transactionPage, setTransactionPage] = useState(1);
  const [transactionQuery, setTransactionQuery] = useState("");
  const [transactionType, setTransactionType] = useState("all");
  const [transactionStatus, setTransactionStatus] = useState("all");
  const [transactionLoading, setTransactionLoading] = useState(true);
  const [transactionError, setTransactionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setUserLoading(true);
      setUserError("");
      try {
        const query = queryString({
          q: userQuery,
          role: userRole,
          status: userStatus,
          page: userPage,
        });
        const response = await fetch(`/api/admin/users?${query}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error(await responseError(response));
        const result = (await response.json()) as UsersResponse;
        setUsers(result.users);
        setUserTotal(result.total);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setUserError(
          error instanceof Error ? error.message : "Impossible de charger les utilisateurs."
        );
      } finally {
        if (!controller.signal.aborted) setUserLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [userQuery, userRole, userStatus, userPage, userRefresh]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setTransactionLoading(true);
      setTransactionError("");
      try {
        const query = queryString({
          q: transactionQuery,
          type: transactionType,
          status: transactionStatus,
          page: transactionPage,
        });
        const response = await fetch(`/api/admin/transactions?${query}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error(await responseError(response));
        const result = (await response.json()) as TransactionsResponse;
        setTransactions(result.transactions);
        setTransactionTotal(result.total);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setTransactionError(
          error instanceof Error ? error.message : "Impossible de charger les transactions."
        );
      } finally {
        if (!controller.signal.aborted) setTransactionLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    transactionQuery,
    transactionType,
    transactionStatus,
    transactionPage,
  ]);

  async function updateUser(
    user: AdminUser,
    change: { role?: string; status?: "active" | "suspended" }
  ) {
    const action = change.status
      ? change.status === "suspended"
        ? "Suspendre"
        : "Réactiver"
      : "Modifier le rôle de";
    const detail =
      change.status === "suspended"
        ? "Ses sessions ouvertes seront fermées."
        : change.role === "admin"
          ? "L’accès au centre est réservé au compte propriétaire configuré."
          : "Cette modification changera ses droits sur FluxJour.";
    if (!window.confirm(`${action} ${user.fullName} ?\n\n${detail}`)) return;

    setUserActionId(user.id);
    setUserMessage("");
    setUserError("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, ...change }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setUserMessage(`${user.fullName} : modification enregistrée.`);
      setUserRefresh((value) => value + 1);
    } catch (error) {
      setUserError(
        error instanceof Error ? error.message : "Impossible de modifier ce compte."
      );
    } finally {
      setUserActionId("");
    }
  }

  async function anonymizeUser(user: AdminUser) {
    const confirmation = [
      `Anonymiser le compte de ${user.fullName} ?`,
      "",
      "L’accès sera désactivé et les coordonnées personnelles supprimées.",
      "Les investissements et transactions seront conservés.",
      "Cette action est irréversible.",
    ].join("\n");
    if (!window.confirm(confirmation)) return;

    setUserActionId(user.id);
    setUserMessage("");
    setUserError("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setUserMessage(`${user.fullName} : compte anonymisé, historique financier conservé.`);
      if (users.length === 1 && userPage > 1) {
        setUserPage((page) => page - 1);
      }
      setUserRefresh((value) => value + 1);
    } catch (error) {
      setUserError(
        error instanceof Error ? error.message : "Impossible d’anonymiser ce compte."
      );
    } finally {
      setUserActionId("");
    }
  }

  const userExportQuery = queryString({
    q: userQuery,
    role: userRole,
    status: userStatus,
    page: 1,
    format: "csv",
  });
  const transactionExportQuery = queryString({
    q: transactionQuery,
    type: transactionType,
    status: transactionStatus,
    page: 1,
    format: "csv",
  });

  return (
    <div className="space-y-6">
      <section
        id="admin-users"
        className="scroll-mt-32 overflow-hidden rounded-2xl border border-slate-200 bg-white"
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-base font-bold text-slate-900">Utilisateurs</h2>
                <span className="text-xs text-slate-500">
                  {userTotal.toLocaleString("fr-FR")} {userTotal === 1 ? "compte" : "comptes"}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Gérez les accès des comptes. Seule l’adresse propriétaire configurée peut ouvrir ce centre.
              </p>
            </div>
          </div>
          <a
            href={`/api/admin/users?${userExportQuery}`}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 lg:self-auto"
          >
            <Download className="h-4 w-4" />
            Exporter les comptes
          </a>
        </div>

        <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-[minmax(240px,1fr)_180px_180px]">
          <label className="relative block">
            <span className="sr-only">Rechercher un utilisateur</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={userQuery}
              onChange={(event) => {
                setUserQuery(event.target.value);
                setUserPage(1);
              }}
              maxLength={100}
              placeholder="Nom ou adresse e-mail"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <label className="block">
            <span className="sr-only">Filtrer les utilisateurs par rôle</span>
            <select
              value={userRole}
              onChange={(event) => {
                setUserRole(event.target.value);
                setUserPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="all">Tous les rôles</option>
              <option value="admin">Administrateur</option>
              <option value="user">Utilisateur</option>
              <option value="demo">Démo</option>
            </select>
          </label>
          <label className="block">
            <span className="sr-only">Filtrer les utilisateurs par statut</span>
            <select
              value={userStatus}
              onChange={(event) => {
                setUserStatus(event.target.value);
                setUserPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Actifs</option>
              <option value="suspended">Suspendus</option>
              <option value="deleted">Anonymisés</option>
            </select>
          </label>
        </div>

        {userError && (
          <p role="alert" className="border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800 sm:px-6">
            {userError}
          </p>
        )}
        {userMessage && (
          <p role="status" className="border-b border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:px-6">
            {userMessage}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead className="bg-white text-[11px] font-semibold text-slate-500">
              <tr className="border-b border-slate-100">
                <th scope="col" className="px-5 py-3">Compte</th>
                <th scope="col" className="px-4 py-3">Rôle</th>
                <th scope="col" className="px-4 py-3 text-right">Solde</th>
                <th scope="col" className="px-4 py-3">Inscription</th>
                <th scope="col" className="px-4 py-3">État</th>
                <th scope="col" className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => {
                const isSelf = user.id === currentAdminId;
                const roleValue = user.isAdmin ? "admin" : user.role;
                const busy = userActionId === user.id;
                return (
                  <tr key={user.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                          <UserRound className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-[240px] truncate text-sm font-semibold text-slate-900">
                            {user.fullName}
                            {isSelf && <span className="ml-1.5 text-[11px] font-medium text-emerald-700">(vous)</span>}
                          </p>
                          <p className="max-w-[240px] truncate text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <label className="sr-only" htmlFor={`role-${user.id}`}>Rôle de {user.fullName}</label>
                      <select
                        id={`role-${user.id}`}
                        value={roleValue}
                        disabled={
                          isSelf ||
                          busy ||
                          user.status === "suspended" ||
                          user.status === "deleted" ||
                          user.isConfiguredAdmin
                        }
                        onChange={(event) => void updateUser(user, { role: event.target.value })}
                        className="h-9 max-w-[150px] rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="user">Utilisateur</option>
                        <option value="demo">Démo</option>
                        <option value="admin" disabled={!user.isConfiguredAdmin}>
                          Administrateur · propriétaire uniquement
                        </option>
                      </select>
                      {user.isConfiguredAdmin && (
                        <p className="mt-1 text-[10px] text-slate-400">Admin configuré</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-num text-xs font-semibold text-slate-800">
                      {formatCurrency(user.balanceCents, true)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                      {formatDateTimeFR(new Date(user.createdAt))}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={user.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isSelf || busy || user.status === "deleted"}
                          onClick={() =>
                            void updateUser(user, {
                              status: user.status === "active" ? "suspended" : "active",
                            })
                          }
                          className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 ${
                            user.status === "active"
                              ? "border border-amber-200 text-amber-800 hover:bg-amber-50"
                              : "bg-emerald-700 text-white hover:bg-emerald-800"
                          }`}
                          title={
                            isSelf
                              ? "Votre propre accès ne peut pas être modifié ici"
                              : user.status === "deleted"
                                ? "Ce compte a été anonymisé"
                                : user.isConfiguredAdmin
                                  ? "Ce rôle est défini dans la configuration du site"
                                  : undefined
                          }
                        >
                          {busy
                            ? "En cours…"
                            : user.status === "deleted"
                              ? "Anonymisé"
                              : user.status === "active"
                                ? "Suspendre"
                                : "Réactiver"}
                        </button>
                        <button
                          type="button"
                          disabled={
                            isSelf ||
                            busy ||
                            user.status === "deleted" ||
                            user.isAdmin
                          }
                          onClick={() => void anonymizeUser(user)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                          title={
                            isSelf
                              ? "Votre propre compte ne peut pas être anonymisé"
                              : user.isAdmin || user.isConfiguredAdmin
                                ? "Les comptes administrateur ne peuvent pas être anonymisés"
                                : user.status === "deleted"
                                  ? "Ce compte a déjà été anonymisé"
                                  : "Anonymiser le compte en conservant son historique"
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Anonymiser
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!userLoading && !userError && users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <p className="text-sm font-semibold text-slate-700">Aucun utilisateur trouvé</p>
                    <p className="mt-1 text-xs text-slate-500">Modifiez la recherche ou les filtres.</p>
                  </td>
                </tr>
              )}
              {userLoading && users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500">
                    Chargement des utilisateurs…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-slate-500">
            {paginationLabel(userPage, 20, userTotal)}
            {userLoading && <span className="ml-2">Mise à jour…</span>}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={userPage <= 1 || userLoading}
              onClick={() => setUserPage((page) => page - 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Précédent
            </button>
            <button
              type="button"
              disabled={userPage * 20 >= userTotal || userLoading}
              onClick={() => setUserPage((page) => page + 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Suivant
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      <section
        id="admin-transactions"
        className="scroll-mt-32 overflow-hidden rounded-2xl border border-slate-200 bg-white"
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-800">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-base font-bold text-slate-900">Transactions et retraits</h2>
                <span className="text-xs text-slate-500">
                  {transactionTotal.toLocaleString("fr-FR")} {transactionTotal === 1 ? "mouvement" : "mouvements"}
                </span>
              </div>
              <p className="mt-1 max-w-2xl text-xs text-slate-500">
                Consultez et exportez les opérations. Les paiements affichés sont simulés ; aucun retrait n’est approuvé ni envoyé depuis ce tableau.
              </p>
            </div>
          </div>
          <a
            href={`/api/admin/transactions?${transactionExportQuery}`}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 lg:self-auto"
          >
            <Download className="h-4 w-4" />
            Exporter l’activité
          </a>
        </div>

        <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-4 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_200px_180px] sm:px-6">
          <label className="relative block">
            <span className="sr-only">Rechercher une transaction</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={transactionQuery}
              onChange={(event) => {
                setTransactionQuery(event.target.value);
                setTransactionPage(1);
              }}
              maxLength={100}
              placeholder="Référence, nom ou e-mail"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
            />
          </label>
          <label className="block">
            <span className="sr-only">Filtrer par type d’opération</span>
            <select
              value={transactionType}
              onChange={(event) => {
                setTransactionType(event.target.value);
                setTransactionPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
            >
              <option value="all">Tous les types</option>
              <option value="withdrawal">Retraits</option>
              <option value="deposit">Dépôts</option>
              <option value="investment">Investissements</option>
              <option value="daily_yield">Gains quotidiens</option>
              <option value="capital_return">Retours de capital</option>
            </select>
          </label>
          <label className="block">
            <span className="sr-only">Filtrer par statut de transaction</span>
            <select
              value={transactionStatus}
              onChange={(event) => {
                setTransactionStatus(event.target.value);
                setTransactionPage(1);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
            >
              <option value="all">Tous les statuts</option>
              <option value="completed">Exécutées</option>
              <option value="pending">En attente</option>
              <option value="failed">Échouées</option>
            </select>
          </label>
        </div>

        {transactionError && (
          <p role="alert" className="border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800 sm:px-6">
            {transactionError}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead className="bg-white text-[11px] font-semibold text-slate-500">
              <tr className="border-b border-slate-100">
                <th scope="col" className="px-5 py-3">Opération</th>
                <th scope="col" className="px-4 py-3">Utilisateur</th>
                <th scope="col" className="px-4 py-3">Statut</th>
                <th scope="col" className="px-4 py-3 text-right">Montant</th>
                <th scope="col" className="px-5 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((transaction) => (
                <tr key={transaction.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="px-5 py-3.5">
                    <p className="text-sm font-semibold text-slate-900">
                      {transaction.type === "withdrawal"
                        ? "Retrait"
                        : transaction.type === "deposit"
                          ? "Dépôt"
                          : transaction.type === "investment"
                            ? "Investissement"
                            : transaction.type === "daily_yield"
                              ? "Gain quotidien"
                              : transaction.type === "capital_return"
                                ? "Retour de capital"
                                : transaction.type}
                    </p>
                    <p className="mt-0.5 max-w-[300px] truncate text-xs text-slate-500">
                      {transaction.reference} · {transaction.methodLabel}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="max-w-[220px] truncate text-sm font-medium text-slate-800">{transaction.userName}</p>
                    <p className="max-w-[220px] truncate text-xs text-slate-500">{transaction.userEmail}</p>
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge status={transaction.status} /></td>
                  <td
                    className={`whitespace-nowrap px-4 py-3.5 text-right font-num text-xs font-bold ${
                      transaction.direction === "credit" ? "text-emerald-700" : "text-slate-900"
                    }`}
                  >
                    {transaction.direction === "credit" ? "+" : "−"}
                    {formatCurrency(transaction.amountCents, true)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs text-slate-500">
                    {formatDateTimeFR(new Date(transaction.createdAt))}
                  </td>
                </tr>
              ))}
              {!transactionLoading && !transactionError && transactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <p className="text-sm font-semibold text-slate-700">Aucune opération trouvée</p>
                    <p className="mt-1 text-xs text-slate-500">Modifiez la recherche ou les filtres.</p>
                  </td>
                </tr>
              )}
              {transactionLoading && transactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-500">
                    Chargement des transactions…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-slate-500">
            {paginationLabel(transactionPage, 25, transactionTotal)}
            {transactionLoading && <span className="ml-2">Mise à jour…</span>}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={transactionPage <= 1 || transactionLoading}
              onClick={() => setTransactionPage((page) => page - 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Précédent
            </button>
            <button
              type="button"
              disabled={transactionPage * 25 >= transactionTotal || transactionLoading}
              onClick={() => setTransactionPage((page) => page + 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Suivant
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
