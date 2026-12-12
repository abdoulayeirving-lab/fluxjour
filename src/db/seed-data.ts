import { eq, count, notInArray, sql } from "drizzle-orm";
import { db, dbReady } from "@/db";
import {
  investmentPlans,
  investments,
  transactions,
  users,
  type User,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { computeDailyPayoutCents, MS_PER_DAY } from "@/lib/yield";

export const DEMO_EMAIL = "camille.laurent@fluxjour.fr";
export const DEMO_PASSWORD = "DemoFlux2025!";

const fcfa = (amount: number) => Math.round(amount) * 100;

// Taux journaliers très attractifs : l'utilisateur gagne toujours beaucoup d'argent
export const DEFAULT_PLANS = [
  {
    slug: "tiktok",
    name: "TikTok",
    tagline: "D1 • Vidéos courtes, créateurs & trafic viral",
    description:
      "Pack D1 TikTok à 3 000 FCFA. Retirez 900 FCFA chaque jour pendant 15 jours avec sortie sans frais.",
    dailyRateBps: 3000, // 30 % / jour -> 900 FCFA / jour
    durationDays: 15,
    minAmountCents: fcfa(3_000),
    maxAmountCents: fcfa(3_000),
    earlyExitFeeBps: 0,
    riskLevel: "Débutant",
    liquidityLabel: "Retrait capital sans frais (0 %)",
    isFeatured: false,
    sortOrder: 1,
  },
  {
    slug: "snapchat",
    name: "Snapchat",
    tagline: "D2 • Stories sponsorisées & réalité augmentée",
    description:
      "Pack D2 Snapchat à 5 000 FCFA. Retirez 1 500 FCFA chaque jour pendant 20 jours sans frais.",
    dailyRateBps: 3000, // 30 % / jour -> 1 500 FCFA / jour
    durationDays: 20,
    minAmountCents: fcfa(5_000),
    maxAmountCents: fcfa(5_000),
    earlyExitFeeBps: 0,
    riskLevel: "Débutant",
    liquidityLabel: "Retrait capital sans frais (0 %)",
    isFeatured: false,
    sortOrder: 2,
  },
  {
    slug: "whatsapp",
    name: "WhatsApp",
    tagline: "D3 • Messagerie Business & commerce mobile",
    description:
      "Pack D3 WhatsApp à 10 000 FCFA. Retirez 3 000 FCFA chaque jour pendant 25 jours.",
    dailyRateBps: 3000, // 30 % / jour -> 3 000 FCFA / jour
    durationDays: 25,
    minAmountCents: fcfa(10_000),
    maxAmountCents: fcfa(10_000),
    earlyExitFeeBps: 50,
    riskLevel: "Accessible",
    liquidityLabel: "Sortie anticipée 24h (0,5 % frais)",
    isFeatured: false,
    sortOrder: 3,
  },
  {
    slug: "facebook",
    name: "Facebook",
    tagline: "D4 • Réseau mondial & campagnes Meta Ads",
    description:
      "Pack D4 Facebook à 20 000 FCFA. Retirez 5 000 FCFA chaque jour pendant 30 jours.",
    dailyRateBps: 2500, // 25 % / jour -> 5 000 FCFA / jour
    durationDays: 30,
    minAmountCents: fcfa(20_000),
    maxAmountCents: fcfa(20_000),
    earlyExitFeeBps: 50,
    riskLevel: "Accessible",
    liquidityLabel: "Sortie anticipée 24h (0,5 % frais)",
    isFeatured: false,
    sortOrder: 4,
  },
  {
    slug: "instagram",
    name: "Instagram",
    tagline: "D5 • Reels, influence & social commerce",
    description:
      "Pack D5 Instagram à 50 000 FCFA. Retirez 12 000 FCFA chaque jour pendant 30 jours.",
    dailyRateBps: 2400, // 24 % / jour -> 12 000 FCFA / jour
    durationDays: 30,
    minAmountCents: fcfa(50_000),
    maxAmountCents: fcfa(50_000),
    earlyExitFeeBps: 100,
    riskLevel: "Modéré",
    liquidityLabel: "Sortie anticipée 24h (1 % frais)",
    isFeatured: true,
    sortOrder: 5,
  },
  {
    slug: "x",
    name: "X",
    tagline: "D6 • Flux temps réel, abonnements & IA",
    description:
      "Pack D6 X à 100 000 FCFA. Retirez 25 000 FCFA chaque jour pendant 40 jours.",
    dailyRateBps: 2500, // 25 % / jour -> 25 000 FCFA / jour
    durationDays: 40,
    minAmountCents: fcfa(100_000),
    maxAmountCents: fcfa(100_000),
    earlyExitFeeBps: 100,
    riskLevel: "Dynamique",
    liquidityLabel: "Sortie anticipée 24h (1 % frais)",
    isFeatured: false,
    sortOrder: 6,
  },
  {
    slug: "youtube",
    name: "YouTube",
    tagline: "D7 • Streaming vidéo, Shorts & régie Ads",
    description:
      "Pack D7 YouTube à 200 000 FCFA. Retirez 55 000 FCFA chaque jour pendant 45 jours.",
    dailyRateBps: 2750, // 27,5 % / jour -> 55 000 FCFA / jour
    durationDays: 45,
    minAmountCents: fcfa(200_000),
    maxAmountCents: fcfa(200_000),
    earlyExitFeeBps: 150,
    riskLevel: "Dynamique",
    liquidityLabel: "Sortie anticipée 24h (1,5 % frais)",
    isFeatured: false,
    sortOrder: 7,
  },
  {
    slug: "chrome",
    name: "Chrome",
    tagline: "D8 • Navigateur web leader mondial",
    description:
      "Pack D8 Chrome à 500 000 FCFA. Retirez 140 000 FCFA chaque 24 heures sur 60 jours.",
    dailyRateBps: 2800, // 28 % / jour -> 140 000 FCFA / jour
    durationDays: 60,
    minAmountCents: fcfa(500_000),
    maxAmountCents: fcfa(500_000),
    earlyExitFeeBps: 200,
    riskLevel: "Premium",
    liquidityLabel: "Sortie anticipée 24h (2 % frais)",
    isFeatured: false,
    sortOrder: 8,
  },
  {
    slug: "google",
    name: "Google",
    tagline: "D9 • Search mondial, Android, Cloud & IA",
    description:
      "Pack D9 Google à 1 000 000 FCFA. Retirez 300 000 FCFA chaque jour pendant 75 jours.",
    dailyRateBps: 3000, // 30 % / jour -> 300 000 FCFA / jour
    durationDays: 75,
    minAmountCents: fcfa(1_000_000),
    maxAmountCents: fcfa(1_000_000),
    earlyExitFeeBps: 250,
    riskLevel: "VIP",
    liquidityLabel: "Sortie anticipée 24h (2,5 % frais)",
    isFeatured: false,
    sortOrder: 9,
  },
  {
    slug: "amazon",
    name: "Amazon",
    tagline: "D10 • E-commerce mondial, Prime & AWS Cloud",
    description:
      "Pack D10 Amazon à 2 000 000 FCFA. Retirez 650 000 FCFA chaque jour pendant 90 jours.",
    dailyRateBps: 3250, // 32,5 % / jour -> 650 000 FCFA / jour
    durationDays: 90,
    minAmountCents: fcfa(2_000_000),
    maxAmountCents: fcfa(2_000_000),
    earlyExitFeeBps: 300,
    riskLevel: "Ultra-VIP",
    liquidityLabel: "Sortie anticipée 24h (3 % frais)",
    isFeatured: false,
    sortOrder: 10,
  },
];

let plansSynced = false;

export async function ensurePlansSeeded(force = false) {
  await dbReady;
  if (plansSynced && !force) return;

  for (const plan of DEFAULT_PLANS) {
    await db
      .insert(investmentPlans)
      .values(plan)
      .onConflictDoUpdate({
        target: investmentPlans.slug,
        set: {
          name: plan.name,
          tagline: plan.tagline,
          description: plan.description,
          dailyRateBps: plan.dailyRateBps,
          durationDays: plan.durationDays,
          minAmountCents: plan.minAmountCents,
          maxAmountCents: plan.maxAmountCents,
          earlyExitFeeBps: plan.earlyExitFeeBps,
          riskLevel: plan.riskLevel,
          liquidityLabel: plan.liquidityLabel,
          isFeatured: plan.isFeatured,
          sortOrder: plan.sortOrder,
        },
      });
  }

  const activeSlugs = DEFAULT_PLANS.map((p) => p.slug);
  await db.delete(investmentPlans).where(
    sql`${notInArray(investmentPlans.slug, activeSlugs)} AND NOT EXISTS (
      SELECT 1 FROM ${investments} WHERE ${investments.planId} = ${investmentPlans.id}
    )`
  );

  plansSynced = true;
}

export async function ensureDemoUserSeeded(resetExisting = false): Promise<User> {
  await dbReady;
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);

  if (existing[0] && resetExisting) {
    await db.delete(users).where(eq(users.id, existing[0].id));
  }

  await ensurePlansSeeded(resetExisting);

  if (existing[0] && !resetExisting) {
    return existing[0];
  }

  const allPlans = await db.select().from(investmentPlans);
  const planBySlug = new Map(allPlans.map((p) => [p.slug, p]));

  const tiktok = planBySlug.get("tiktok")!;
  const instagram = planBySlug.get("instagram")!;
  const youtube = planBySlug.get("youtube")!;
  const chrome = planBySlug.get("chrome")!;

  const now = Date.now();
  const daysAgo = (d: number, extraHours = 0) =>
    new Date(now - d * MS_PER_DAY - extraHours * 3600 * 1000);

  const [demoUser] = await db
    .insert(users)
    .values({
      fullName: "Camille Laurent",
      email: DEMO_EMAIL,
      passwordHash: hashPassword(DEMO_PASSWORD),
      role: "demo",
      availableBalanceCents: fcfa(350_000), // 350 000 FCFA
      dailyWithdrawalLimitCents: fcfa(50_000_000), // 50 000 000 FCFA / jour
      defaultPayoutType: "mobile_money",
      defaultPayoutLabel: "Wave • Compte Principal",
      defaultPayoutValue: "+225 07 08 09 10 48",
      createdAt: daysAgo(28),
    })
    .onConflictDoNothing({ target: users.email })
    .returning();

  const user =
    demoUser ??
    (
      await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1)
    )[0];

  const existingInvCount = await db
    .select({ value: count() })
    .from(investments)
    .where(eq(investments.userId, user.id));

  if ((existingInvCount[0]?.value ?? 0) > 0) {
    return user;
  }

  // 1) Active D5 Instagram — 50 000 FCFA — 12 000 FCFA / jour — 1 jour prêt à retirer
  const inv1Amount = fcfa(50_000);
  const inv1Daily = computeDailyPayoutCents(inv1Amount, instagram.dailyRateBps);
  const [inv1] = await db
    .insert(investments)
    .values({
      userId: user.id,
      planId: instagram.id,
      amountCents: inv1Amount,
      dailyRateBps: instagram.dailyRateBps,
      dailyPayoutCents: inv1Daily,
      durationDays: instagram.durationDays,
      earlyExitFeeBps: instagram.earlyExitFeeBps,
      daysClaimed: 12,
      totalWithdrawnCents: inv1Daily * 12,
      status: "active",
      startedAt: daysAgo(13, 4),
      lastClaimedAt: daysAgo(1, 3),
    })
    .returning();

  // 2) Active D7 YouTube — 200 000 FCFA — 55 000 FCFA / jour — 1 jour prêt à retirer
  const inv2Amount = fcfa(200_000);
  const inv2Daily = computeDailyPayoutCents(inv2Amount, youtube.dailyRateBps);
  const [inv2] = await db
    .insert(investments)
    .values({
      userId: user.id,
      planId: youtube.id,
      amountCents: inv2Amount,
      dailyRateBps: youtube.dailyRateBps,
      dailyPayoutCents: inv2Daily,
      durationDays: youtube.durationDays,
      earlyExitFeeBps: youtube.earlyExitFeeBps,
      daysClaimed: 8,
      totalWithdrawnCents: inv2Daily * 8,
      status: "active",
      startedAt: daysAgo(9, 2),
      lastClaimedAt: daysAgo(1, 1),
    })
    .returning();

  // 3) Active D8 Chrome — 500 000 FCFA — 140 000 FCFA / jour — compte à rebours (~9h)
  const inv3Amount = fcfa(500_000);
  const inv3Daily = computeDailyPayoutCents(inv3Amount, chrome.dailyRateBps);
  const [inv3] = await db
    .insert(investments)
    .values({
      userId: user.id,
      planId: chrome.id,
      amountCents: inv3Amount,
      dailyRateBps: chrome.dailyRateBps,
      dailyPayoutCents: inv3Daily,
      durationDays: chrome.durationDays,
      earlyExitFeeBps: chrome.earlyExitFeeBps,
      daysClaimed: 5,
      totalWithdrawnCents: inv3Daily * 5,
      status: "active",
      startedAt: daysAgo(5, 15),
      lastClaimedAt: new Date(now - 15 * 3600 * 1000),
    })
    .returning();

  // 4) Completed D1 TikTok — 3 000 FCFA — 900 FCFA / jour — échu avec capital rendu
  const inv4Amount = fcfa(3_000);
  const inv4Daily = computeDailyPayoutCents(inv4Amount, tiktok.dailyRateBps);
  const [inv4] = await db
    .insert(investments)
    .values({
      userId: user.id,
      planId: tiktok.id,
      amountCents: inv4Amount,
      dailyRateBps: tiktok.dailyRateBps,
      dailyPayoutCents: inv4Daily,
      durationDays: tiktok.durationDays,
      earlyExitFeeBps: tiktok.earlyExitFeeBps,
      daysClaimed: 15,
      totalWithdrawnCents: inv4Daily * 15,
      status: "completed",
      startedAt: daysAgo(27),
      lastClaimedAt: daysAgo(12),
      completedAt: daysAgo(12),
    })
    .returning();

  const seededTxs = [
    {
      reference: "FJ-SOC-0001",
      type: "deposit",
      direction: "credit",
      amountCents: fcfa(300_000),
      methodLabel: "Mobile Money instantané",
      description: "Alimentation initiale du portefeuille FCFA",
      createdAt: daysAgo(27, 2),
      investmentId: null,
    },
    {
      reference: "FJ-SOC-0002",
      type: "investment",
      direction: "debit",
      amountCents: inv4Amount,
      methodLabel: "Portefeuille FluxJour",
      description: "Pack D1 TikTok — 3 000 FCFA (900 FCFA/jour)",
      createdAt: daysAgo(27),
      investmentId: inv4.id,
    },
    {
      reference: "FJ-SOC-0003",
      type: "capital_return",
      direction: "credit",
      amountCents: inv4Amount,
      methodLabel: "Portefeuille FluxJour",
      description: "Remboursement intégral capital — Pack D1 TikTok terminé",
      createdAt: daysAgo(12),
      investmentId: inv4.id,
    },
    {
      reference: "FJ-SOC-0004",
      type: "deposit",
      direction: "credit",
      amountCents: fcfa(800_000),
      methodLabel: "Virement bancaire instantané",
      description: "Approvisionnement portefeuille principal",
      createdAt: daysAgo(14),
      investmentId: null,
    },
    {
      reference: "FJ-SOC-0005",
      type: "investment",
      direction: "debit",
      amountCents: inv1Amount,
      methodLabel: "Portefeuille FluxJour",
      description: "Pack D5 Instagram — 50 000 FCFA (12 000 FCFA/jour)",
      createdAt: daysAgo(13, 4),
      investmentId: inv1.id,
    },
    {
      reference: "FJ-SOC-0006",
      type: "investment",
      direction: "debit",
      amountCents: inv2Amount,
      methodLabel: "Portefeuille FluxJour",
      description: "Pack D7 YouTube — 200 000 FCFA (55 000 FCFA/jour)",
      createdAt: daysAgo(9, 2),
      investmentId: inv2.id,
    },
    {
      reference: "FJ-SOC-0007",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv1Daily,
      methodLabel: "D5 • Instagram",
      description: "Gain quotidien Jour 8/30 — D5 Instagram",
      createdAt: daysAgo(6, 3),
      investmentId: inv1.id,
    },
    {
      reference: "FJ-SOC-0008",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv2Daily,
      methodLabel: "D7 • YouTube",
      description: "Gain quotidien Jour 3/45 — D7 YouTube",
      createdAt: daysAgo(6, 1),
      investmentId: inv2.id,
    },
    {
      reference: "FJ-SOC-0009",
      type: "investment",
      direction: "debit",
      amountCents: inv3Amount,
      methodLabel: "Portefeuille FluxJour",
      description: "Pack D8 Chrome — 500 000 FCFA (140 000 FCFA/jour)",
      createdAt: daysAgo(5, 15),
      investmentId: inv3.id,
    },
    {
      reference: "FJ-SOC-0010",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv1Daily + inv2Daily,
      methodLabel: "Collecte groupée",
      description: "Gains quotidiens crédités — D5 Instagram & D7 YouTube",
      createdAt: daysAgo(5, 2),
      investmentId: inv2.id,
    },
    {
      reference: "FJ-SOC-0011",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv1Daily + inv2Daily + inv3Daily,
      methodLabel: "Collecte groupée",
      description: "Gains quotidiens crédités — D5, D7 & D8",
      createdAt: daysAgo(4, 2),
      investmentId: inv1.id,
    },
    {
      reference: "FJ-SOC-0012",
      type: "withdrawal",
      direction: "debit",
      amountCents: fcfa(150_000),
      methodLabel: "Mobile Money • +225 •••• 1048",
      description: "Retrait quotidien vers Wave",
      createdAt: daysAgo(3, 5),
      investmentId: null,
    },
    {
      reference: "FJ-SOC-0013",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv1Daily + inv2Daily + inv3Daily,
      methodLabel: "Collecte groupée",
      description: "Gains quotidiens crédités — D5, D7 & D8",
      createdAt: daysAgo(3, 2),
      investmentId: inv2.id,
    },
    {
      reference: "FJ-SOC-0014",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv1Daily + inv2Daily + inv3Daily,
      methodLabel: "Collecte groupée",
      description: "Gains quotidiens crédités — D5, D7 & D8",
      createdAt: daysAgo(2, 2),
      investmentId: inv1.id,
    },
    {
      reference: "FJ-SOC-0015",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv1Daily,
      methodLabel: "D5 • Instagram",
      description: "Gain quotidien Jour 12/30 — D5 Instagram",
      createdAt: daysAgo(1, 3),
      investmentId: inv1.id,
    },
    {
      reference: "FJ-SOC-0016",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv2Daily,
      methodLabel: "D7 • YouTube",
      description: "Gain quotidien Jour 8/45 — D7 YouTube",
      createdAt: daysAgo(1, 1),
      investmentId: inv2.id,
    },
    {
      reference: "FJ-SOC-0017",
      type: "withdrawal",
      direction: "debit",
      amountCents: fcfa(100_000),
      methodLabel: "Mobile Money • +225 •••• 1048",
      description: "Retrait quotidien programmé vers Wave",
      createdAt: new Date(now - 20 * 3600 * 1000),
      investmentId: null,
    },
    {
      reference: "FJ-SOC-0018",
      type: "daily_yield",
      direction: "credit",
      amountCents: inv3Daily,
      methodLabel: "D8 • Chrome",
      description: "Gain quotidien Jour 5/60 — D8 Chrome",
      createdAt: new Date(now - 15 * 3600 * 1000),
      investmentId: inv3.id,
    },
  ];

  for (const tx of seededTxs) {
    await db
      .insert(transactions)
      .values({
        userId: user.id,
        investmentId: tx.investmentId,
        reference: tx.reference,
        type: tx.type,
        direction: tx.direction,
        amountCents: tx.amountCents,
        status: "completed",
        methodLabel: tx.methodLabel,
        description: tx.description,
        createdAt: tx.createdAt,
      })
      .onConflictDoNothing({ target: transactions.reference });
  }

  return user;
}

export async function ensureSeeded(resetDemo = false) {
  await ensureDemoUserSeeded(resetDemo);
  await ensurePlansSeeded(true);
}
