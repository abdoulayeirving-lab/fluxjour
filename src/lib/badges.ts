import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  investments,
  learningProgress,
  transactions,
  userBadges,
  users,
} from "@/db/schema";
import {
  LEARNING_TOTAL_ARTICLES,
  LEARNING_TOTAL_QUIZ_ARTICLES,
} from "@/lib/learning";
import { createNotification } from "@/lib/notifications";

export type BadgeCategory =
  | "Démarrage"
  | "Investissement"
  | "Retraits"
  | "Assiduité"
  | "Diversification"
  | "Apprentissage";

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  icon: string; // nom d'icône lucide
  category: BadgeCategory;
  requirement: string;
  check: (facts: BadgeFacts) => boolean;
  progress?: (facts: BadgeFacts) => { current: number; target: number };
}

export interface BadgeFacts {
  accountAgeDays: number;
  depositCount: number;
  totalDepositedCents: number;
  investmentCount: number;
  activeInvestments: number;
  completedInvestments: number;
  withdrawnEarlyInvestments: number;
  totalInvestedCents: number;
  totalYieldCents: number;
  totalWithdrawnCents: number;
  totalCapitalReturnedCents: number;
  withdrawalCount: number;
  claimCount: number;
  distinctPlans: number;
  currentStreakDays: number;
  longestStreakDays: number;
  claimedInvestmentCount: number;
  learningReadCount: number;
  learningQuizPassedCount: number;
  learningTotalArticles: number;
  learningTotalQuizArticles: number;
  learningAllCompleted: boolean;
}

export interface SerializedBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: BadgeCategory;
  requirement: string;
  earned: boolean;
  earnedAt: string | null;
  progress: { current: number; target: number; percent: number } | null;
}

const FCFA = 100; // centièmes FCFA par FCFA
const fcfaCents = (amountFcfa: number) => amountFcfa * FCFA;

function numericProgress(
  pick: (f: BadgeFacts) => number,
  target: number
): (facts: BadgeFacts) => { current: number; target: number } {
  return (facts) => ({ current: pick(facts), target });
}

export const BADGE_CATALOG: BadgeDef[] = [
  // ---- Démarrage ----
  {
    id: "bienvenue",
    name: "Bienvenue",
    description: "Créer votre compte FluxJour.",
    icon: "Sparkles",
    category: "Démarrage",
    requirement: "Compte créé",
    check: () => true,
  },
  {
    id: "premier-depot",
    name: "Premier dépôt",
    description: "Alimenter votre portefeuille pour la première fois.",
    icon: "PiggyBank",
    category: "Démarrage",
    requirement: "1 dépôt",
    check: (f) => f.depositCount >= 1,
    progress: numericProgress((f) => f.depositCount, 1),
  },
  {
    id: "premier-investissement",
    name: "Premier investissement",
    description: "Souscrire votre premier pack.",
    icon: "Rocket",
    category: "Démarrage",
    requirement: "1 investissement",
    check: (f) => f.investmentCount >= 1,
    progress: numericProgress((f) => f.investmentCount, 1),
  },
  {
    id: "premier-rendement",
    name: "Premier rendement",
    description: "Encaisser votre premier versement quotidien.",
    icon: "TrendingUp",
    category: "Démarrage",
    requirement: "1 versement quotidien perçu",
    check: (f) => f.claimCount >= 1,
    progress: numericProgress((f) => f.claimCount, 1),
  },
  {
    id: "premier-retrait",
    name: "Premier retrait",
    description: "Effectuer votre premier retrait externe.",
    icon: "Send",
    category: "Démarrage",
    requirement: "1 retrait",
    check: (f) => f.withdrawalCount >= 1,
    progress: numericProgress((f) => f.withdrawalCount, 1),
  },
  {
    id: "premier-plan-termine",
    name: "Premier plan terminé",
    description: "Voir un pack arriver à échéance, capital rendu.",
    icon: "CircleCheck",
    category: "Démarrage",
    requirement: "1 plan clôturé",
    check: (f) => f.completedInvestments >= 1,
    progress: numericProgress((f) => f.completedInvestments, 1),
  },
  // ---- Investissement ----
  {
    id: "investi-10k",
    name: "Investisseur 10 000",
    description: "10 000 FCFA investis au total.",
    icon: "Coins",
    category: "Investissement",
    requirement: "10 000 FCFA investis",
    check: (f) => f.totalInvestedCents >= fcfaCents(10_000),
    progress: numericProgress((f) => f.totalInvestedCents, fcfaCents(10_000)),
  },
  {
    id: "investi-100k",
    name: "Investisseur 100 000",
    description: "100 000 FCFA investis au total.",
    icon: "Landmark",
    category: "Investissement",
    requirement: "100 000 FCFA investis",
    check: (f) => f.totalInvestedCents >= fcfaCents(100_000),
    progress: numericProgress((f) => f.totalInvestedCents, fcfaCents(100_000)),
  },
  {
    id: "investi-1m",
    name: "Investisseur 1 000 000",
    description: "1 000 000 FCFA investis au total.",
    icon: "Crown",
    category: "Investissement",
    requirement: "1 000 000 FCFA investis",
    check: (f) => f.totalInvestedCents >= fcfaCents(1_000_000),
    progress: numericProgress((f) => f.totalInvestedCents, fcfaCents(1_000_000)),
  },
  {
    id: "revenus-100k",
    name: "Rendements 100 000",
    description: "100 000 FCFA de rendements perçus.",
    icon: "TrendingUp",
    category: "Investissement",
    requirement: "100 000 FCFA de gains",
    check: (f) => f.totalYieldCents >= fcfaCents(100_000),
    progress: numericProgress((f) => f.totalYieldCents, fcfaCents(100_000)),
  },
  // ---- Retraits ----
  {
    id: "retraits-100k",
    name: "Retraits 100 000",
    description: "100 000 FCFA retirés au total.",
    icon: "Wallet",
    category: "Retraits",
    requirement: "100 000 FCFA retirés",
    check: (f) => f.totalWithdrawnCents >= fcfaCents(100_000),
    progress: numericProgress((f) => f.totalWithdrawnCents, fcfaCents(100_000)),
  },
  {
    id: "retraits-1m",
    name: "Retraits 1 000 000",
    description: "1 000 000 FCFA retirés au total.",
    icon: "Gem",
    category: "Retraits",
    requirement: "1 000 000 FCFA retirés",
    check: (f) => f.totalWithdrawnCents >= fcfaCents(1_000_000),
    progress: numericProgress((f) => f.totalWithdrawnCents, fcfaCents(1_000_000)),
  },
  {
    id: "retraits-10",
    name: "Retrait régulier",
    description: "Effectuer 10 retraits.",
    icon: "Receipt",
    category: "Retraits",
    requirement: "10 retraits",
    check: (f) => f.withdrawalCount >= 10,
    progress: numericProgress((f) => f.withdrawalCount, 10),
  },
  {
    id: "retraits-50",
    name: "Retrait expert",
    description: "Effectuer 50 retraits.",
    icon: "FileText",
    category: "Retraits",
    requirement: "50 retraits",
    check: (f) => f.withdrawalCount >= 50,
    progress: numericProgress((f) => f.withdrawalCount, 50),
  },
  // ---- Assiduité ----
  {
    id: "rendements-10",
    name: "Collecteur assidu",
    description: "Percevoir 10 versements quotidiens.",
    icon: "Clock",
    category: "Assiduité",
    requirement: "10 versements",
    check: (f) => f.claimCount >= 10,
    progress: numericProgress((f) => f.claimCount, 10),
  },
  {
    id: "rendements-50",
    name: "Collecteur confirmé",
    description: "Percevoir 50 versements quotidiens.",
    icon: "Zap",
    category: "Assiduité",
    requirement: "50 versements",
    check: (f) => f.claimCount >= 50,
    progress: numericProgress((f) => f.claimCount, 50),
  },
  {
    id: "rendements-100",
    name: "Centurion",
    description: "Percevoir 100 versements quotidiens.",
    icon: "Medal",
    category: "Assiduité",
    requirement: "100 versements",
    check: (f) => f.claimCount >= 100,
    progress: numericProgress((f) => f.claimCount, 100),
  },
  {
    id: "serie-3",
    name: "Série de 3 jours",
    description: "3 jours consécutifs avec des versements perçus.",
    icon: "Flame",
    category: "Assiduité",
    requirement: "3 jours d'affilée",
    check: (f) => f.currentStreakDays >= 3 || f.longestStreakDays >= 3,
    progress: numericProgress(
      (f) => Math.max(f.currentStreakDays, f.longestStreakDays),
      3
    ),
  },
  {
    id: "serie-7",
    name: "Semaine parfaite",
    description: "7 jours consécutifs avec des versements perçus.",
    icon: "Flame",
    category: "Assiduité",
    requirement: "7 jours d'affilée",
    check: (f) => f.currentStreakDays >= 7 || f.longestStreakDays >= 7,
    progress: numericProgress(
      (f) => Math.max(f.currentStreakDays, f.longestStreakDays),
      7
    ),
  },
  {
    id: "serie-30",
    name: "Mois inébranlable",
    description: "30 jours consécutifs avec des versements perçus.",
    icon: "Trophy",
    category: "Assiduité",
    requirement: "30 jours d'affilée",
    check: (f) => f.currentStreakDays >= 30 || f.longestStreakDays >= 30,
    progress: numericProgress(
      (f) => Math.max(f.currentStreakDays, f.longestStreakDays),
      30
    ),
  },
  {
    id: "actifs-3",
    name: "Portefeuille actif",
    description: "3 plans actifs en même temps.",
    icon: "Layers",
    category: "Assiduité",
    requirement: "3 plans actifs",
    check: (f) => f.activeInvestments >= 3,
    progress: numericProgress((f) => f.activeInvestments, 3),
  },
  {
    id: "actifs-5",
    name: "Portefeuille étoffé",
    description: "5 plans actifs en même temps.",
    icon: "Layers",
    category: "Assiduité",
    requirement: "5 plans actifs",
    check: (f) => f.activeInvestments >= 5,
    progress: numericProgress((f) => f.activeInvestments, 5),
  },
  {
    id: "membre-30",
    name: "Membre d'un mois",
    description: "30 jours depuis la création de votre compte.",
    icon: "CalendarCheck",
    category: "Assiduité",
    requirement: "30 jours d'ancienneté",
    check: (f) => f.accountAgeDays >= 30,
    progress: numericProgress((f) => f.accountAgeDays, 30),
  },
  // ---- Diversification ----
  {
    id: "diversification-3",
    name: "Diversification",
    description: "Souscrire à 3 packs différents.",
    icon: "ShieldCheck",
    category: "Diversification",
    requirement: "3 packs différents",
    check: (f) => f.distinctPlans >= 3,
    progress: numericProgress((f) => f.distinctPlans, 3),
  },
  {
    id: "diversification-5",
    name: "Portefeuille équilibré",
    description: "Souscrire à 5 packs différents.",
    icon: "Scale",
    category: "Diversification",
    requirement: "5 packs différents",
    check: (f) => f.distinctPlans >= 5,
    progress: numericProgress((f) => f.distinctPlans, 5),
  },
  {
    id: "diversification-10",
    name: "Collectionneur",
    description: "Souscrire à 10 packs différents.",
    icon: "Award",
    category: "Diversification",
    requirement: "10 packs différents",
    check: (f) => f.distinctPlans >= 10,
    progress: numericProgress((f) => f.distinctPlans, 10),
  },
  // ---- Apprentissage ----
  {
    id: "apprenti",
    name: "Apprenti",
    description: "Lire votre premier article du centre d'apprentissage.",
    icon: "BookOpen",
    category: "Apprentissage",
    requirement: "1 article lu",
    check: (f) => f.learningReadCount >= 1,
    progress: numericProgress((f) => f.learningReadCount, 1),
  },
  {
    id: "apprenant",
    name: "Apprenant",
    description: "Lire 3 articles du centre d'apprentissage.",
    icon: "GraduationCap",
    category: "Apprentissage",
    requirement: "3 articles lus",
    check: (f) => f.learningReadCount >= 3,
    progress: numericProgress((f) => f.learningReadCount, 3),
  },
  {
    id: "expert",
    name: "Expert FluxJour",
    description: "Lire tous les articles du centre d'apprentissage.",
    icon: "GraduationCap",
    category: "Apprentissage",
    requirement: `${LEARNING_TOTAL_ARTICLES} articles lus`,
    check: (f) => f.learningAllCompleted,
    progress: numericProgress(
      (f) => f.learningReadCount,
      LEARNING_TOTAL_ARTICLES
    ),
  },
  {
    id: "quiz-master",
    name: "Quiz Master",
    description: "Réussir les quiz de tous les articles.",
    icon: "Target",
    category: "Apprentissage",
    requirement: `${LEARNING_TOTAL_QUIZ_ARTICLES} quiz réussis`,
    check: (f) =>
      f.learningQuizPassedCount >= f.learningTotalQuizArticles &&
      f.learningTotalQuizArticles > 0,
    progress: numericProgress(
      (f) => f.learningQuizPassedCount,
      LEARNING_TOTAL_QUIZ_ARTICLES
    ),
  },
];

function utcDayKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

function computeStreaks(dayKeysSortedDesc: string[], now: Date): {
  currentStreakDays: number;
  longestStreakDays: number;
} {
  const days = new Set(dayKeysSortedDesc);
  if (days.size === 0) return { currentStreakDays: 0, longestStreakDays: 0 };

  // Série en cours : jours consécutifs se terminant aujourd'hui ou hier
  let currentStreakDays = 0;
  const cursor = new Date(now);
  cursor.setUTCHours(0, 0, 0, 0);
  if (!days.has(utcDayKey(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (days.has(utcDayKey(cursor))) {
    currentStreakDays += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  // Plus longue série historique
  const sortedAsc = [...days].sort();
  let longestStreakDays = 1;
  let run = 1;
  for (let i = 1; i < sortedAsc.length; i++) {
    const prev = new Date(`${sortedAsc[i - 1]}T00:00:00Z`);
    const curr = new Date(`${sortedAsc[i]}T00:00:00Z`);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000)
    );
    if (diffDays === 1) {
      run += 1;
      longestStreakDays = Math.max(longestStreakDays, run);
    } else {
      run = 1;
    }
  }

  return {
    currentStreakDays,
    longestStreakDays: Math.max(longestStreakDays, currentStreakDays),
  };
}

export async function computeBadgeFacts(userId: string): Promise<BadgeFacts> {
  const now = new Date();

  const [userRows, investmentRows, txAggRows, dailyYieldRows, learningRows] =
    await Promise.all([
      db
        .select({ createdAt: users.createdAt })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1),
      db
        .select({
          planId: investments.planId,
          status: investments.status,
          amountCents: investments.amountCents,
        })
        .from(investments)
        .where(eq(investments.userId, userId)),
      db
        .select({
          depositCount:
            sql<number>`COUNT(*) FILTER (WHERE ${transactions.type} = 'deposit')`.mapWith(
              Number
            ),
          totalDepositedCents:
            sql<number>`COALESCE(SUM(${transactions.amountCents}) FILTER (WHERE ${transactions.type} = 'deposit'), 0)`.mapWith(
              Number
            ),
          investmentCount:
            sql<number>`COUNT(*) FILTER (WHERE ${transactions.type} = 'investment')`.mapWith(
              Number
            ),
          totalInvestedCents:
            sql<number>`COALESCE(SUM(${transactions.amountCents}) FILTER (WHERE ${transactions.type} = 'investment'), 0)`.mapWith(
              Number
            ),
          totalYieldCents:
            sql<number>`COALESCE(SUM(${transactions.amountCents}) FILTER (WHERE ${transactions.type} = 'daily_yield'), 0)`.mapWith(
              Number
            ),
          claimCount:
            sql<number>`COUNT(*) FILTER (WHERE ${transactions.type} = 'daily_yield')`.mapWith(
              Number
            ),
          totalWithdrawnCents:
            sql<number>`COALESCE(SUM(${transactions.amountCents}) FILTER (WHERE ${transactions.type} = 'withdrawal'), 0)`.mapWith(
              Number
            ),
          withdrawalCount:
            sql<number>`COUNT(*) FILTER (WHERE ${transactions.type} = 'withdrawal')`.mapWith(
              Number
            ),
          totalCapitalReturnedCents:
            sql<number>`COALESCE(SUM(${transactions.amountCents}) FILTER (WHERE ${transactions.type} = 'capital_return'), 0)`.mapWith(
              Number
            ),
          claimedInvestmentCount:
            sql<number>`COUNT(DISTINCT ${transactions.investmentId}) FILTER (WHERE ${transactions.type} = 'daily_yield')`.mapWith(
              Number
            ),
        })
        .from(transactions)
        .where(eq(transactions.userId, userId)),
      db
        .select({ createdAt: transactions.createdAt })
        .from(transactions)
        .where(
          sql`${transactions.userId} = ${userId} AND ${transactions.type} = 'daily_yield'`
        ),
      db
        .select({
          readAt: learningProgress.readAt,
          quizPassed: learningProgress.quizPassed,
        })
        .from(learningProgress)
        .where(eq(learningProgress.userId, userId)),
    ]);

  const agg = txAggRows[0];
  const investmentPlanIds = new Set(investmentRows.map((r) => r.planId));
  const activeInvestments = investmentRows.filter((r) => r.status === "active").length;
  const completedInvestments = investmentRows.filter(
    (r) => r.status === "completed"
  ).length;
  const withdrawnEarlyInvestments = investmentRows.filter(
    (r) => r.status === "withdrawn_early"
  ).length;

  // totalInvested fallback sur la table investments si les transactions manquent
  const totalInvestedFromInvestments = investmentRows.reduce(
    (sum, r) => sum + Number(r.amountCents ?? 0),
    0
  );

  const dayKeys = [...new Set(dailyYieldRows.map((r) => utcDayKey(new Date(r.createdAt))))];
  const { currentStreakDays, longestStreakDays } = computeStreaks(dayKeys, now);

  const learningReadCount = learningRows.filter((r) => r.readAt !== null).length;
  const learningQuizPassedCount = learningRows.filter((r) => r.quizPassed).length;

  const accountCreatedAt = userRows[0]?.createdAt
    ? new Date(userRows[0].createdAt)
    : now;
  const accountAgeDays = Math.max(
    0,
    Math.floor((now.getTime() - accountCreatedAt.getTime()) / (24 * 60 * 60 * 1000))
  );

  return {
    accountAgeDays,
    depositCount: Number(agg?.depositCount ?? 0),
    totalDepositedCents: Number(agg?.totalDepositedCents ?? 0),
    investmentCount: Math.max(
      Number(agg?.investmentCount ?? 0),
      investmentRows.length
    ),
    activeInvestments,
    completedInvestments,
    withdrawnEarlyInvestments,
    totalInvestedCents: Number(agg?.totalInvestedCents ?? 0) || totalInvestedFromInvestments,
    totalYieldCents: Number(agg?.totalYieldCents ?? 0),
    totalWithdrawnCents: Number(agg?.totalWithdrawnCents ?? 0),
    totalCapitalReturnedCents: Number(agg?.totalCapitalReturnedCents ?? 0),
    withdrawalCount: Number(agg?.withdrawalCount ?? 0),
    claimCount: Number(agg?.claimCount ?? 0),
    distinctPlans: investmentPlanIds.size,
    currentStreakDays,
    longestStreakDays,
    claimedInvestmentCount: Number(agg?.claimedInvestmentCount ?? 0),
    learningReadCount,
    learningQuizPassedCount,
    learningTotalArticles: LEARNING_TOTAL_ARTICLES,
    learningTotalQuizArticles: LEARNING_TOTAL_QUIZ_ARTICLES,
    learningAllCompleted: learningReadCount >= LEARNING_TOTAL_ARTICLES,
  };
}

/**
 * Évalue le catalogue, insère les badges nouvellement débloqués,
 * crée une notification pour chaque badge obtenu. Renvoie les badges nouveaux.
 */
export async function evaluateBadges(userId: string): Promise<SerializedBadge[]> {
  const facts = await computeBadgeFacts(userId);

  const earnedRows = await db
    .select({ badgeId: userBadges.badgeId })
    .from(userBadges)
    .where(eq(userBadges.userId, userId));
  const alreadyEarned = new Set(earnedRows.map((r) => r.badgeId));

  const toUnlock = BADGE_CATALOG.filter(
    (b) => !alreadyEarned.has(b.id) && b.check(facts)
  );
  if (toUnlock.length === 0) return [];

  const inserted = await db
    .insert(userBadges)
    .values(
      toUnlock.map((b) => ({
        userId,
        badgeId: b.id,
        metadata: {},
      }))
    )
    .onConflictDoNothing({
      target: [userBadges.userId, userBadges.badgeId],
    })
    .returning({ badgeId: userBadges.badgeId });

  const insertedIds = new Set(inserted.map((r) => r.badgeId));
  const newlyEarned = toUnlock.filter((b) => insertedIds.has(b.id));

  for (const badge of newlyEarned) {
    await createNotification(userId, {
      type: "badge",
      title: `Badge débloqué : ${badge.name}`,
      body: badge.description,
      link: "/badges",
      dedupeKey: `badge:${userId}:${badge.id}`,
    });
  }

  return newlyEarned.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    icon: b.icon,
    category: b.category,
    requirement: b.requirement,
    earned: true,
    earnedAt: new Date().toISOString(),
    progress: null,
  }));
}

export async function getUserBadges(userId: string): Promise<{
  badges: SerializedBadge[];
  earnedCount: number;
  totalCount: number;
  facts: BadgeFacts;
  newlyEarned: SerializedBadge[];
}> {
  const newlyEarned = await evaluateBadges(userId);
  const facts = await computeBadgeFacts(userId);

  const earnedRows = await db
    .select({
      badgeId: userBadges.badgeId,
      earnedAt: userBadges.earnedAt,
    })
    .from(userBadges)
    .where(eq(userBadges.userId, userId));

  const earnedMap = new Map(
    earnedRows.map((r) => [r.badgeId, new Date(r.earnedAt).toISOString()])
  );

  const badges: SerializedBadge[] = BADGE_CATALOG.map((b) => {
    const earnedAt = earnedMap.get(b.id) ?? null;
    let progress: SerializedBadge["progress"] = null;
    if (!earnedAt && b.progress) {
      const p = b.progress(facts);
      const current = Math.max(0, Math.min(p.target, Math.floor(p.current)));
      progress = {
        current,
        target: p.target,
        percent: p.target > 0 ? Math.round((current / p.target) * 100) : 0,
      };
    }
    return {
      id: b.id,
      name: b.name,
      description: b.description,
      icon: b.icon,
      category: b.category,
      requirement: b.requirement,
      earned: Boolean(earnedAt),
      earnedAt,
      progress,
    };
  });

  return {
    badges,
    earnedCount: badges.filter((b) => b.earned).length,
    totalCount: badges.length,
    facts,
    newlyEarned,
  };
}

export async function safeEvaluateBadges(userId: string): Promise<SerializedBadge[]> {
  try {
    return await evaluateBadges(userId);
  } catch (error) {
    console.error("evaluateBadges error:", error);
    return [];
  }
}

export function getBadgeDef(id: string): BadgeDef | null {
  return BADGE_CATALOG.find((b) => b.id === id) ?? null;
}
