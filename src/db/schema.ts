import {
  pgTable,
  uuid,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
  index,
  unique,
  jsonb,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("user"), // 'user' | 'demo'
    status: text("status").notNull().default("active"),
    availableBalanceCents: bigint("available_balance_cents", { mode: "number" })
      .notNull()
      .default(0),
    dailyWithdrawalLimitCents: bigint("daily_withdrawal_limit_cents", {
      mode: "number",
    })
      .notNull()
      .default(5_000_000_000), // 50 000 000 FCFA par jour
    defaultPayoutType: text("default_payout_type")
      .notNull()
      .default("mobile_money"), // 'wave' | 'mobile_money' | 'sepa' | 'card'
    defaultPayoutLabel: text("default_payout_label")
      .notNull()
      .default("Mobile Money principal"),
    defaultPayoutValue: text("default_payout_value")
      .notNull()
      .default("+225 07 •• •• •• 48"),
    referralCode: text("referral_code").notNull(),
    referredByUserId: uuid("referred_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" }
    ),
    referralRewardedAt: timestamp("referral_rewarded_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("users_referral_code_unique").on(table.referralCode),
    index("users_referred_by_user_id_idx").on(table.referredByUserId),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);

export const investmentPlans = pgTable("investment_plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  dailyRateBps: integer("daily_rate_bps").notNull(), // e.g. 125 = 1.25%
  durationDays: integer("duration_days").notNull(),
  minAmountCents: bigint("min_amount_cents", { mode: "number" }).notNull(),
  maxAmountCents: bigint("max_amount_cents", { mode: "number" }).notNull(),
  earlyExitFeeBps: integer("early_exit_fee_bps").notNull().default(0), // e.g. 100 = 1.00%
  riskLevel: text("risk_level").notNull().default("Modéré"),
  liquidityLabel: text("liquidity_label").notNull(),
  isFeatured: boolean("is_featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const investments = pgTable(
  "investments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: uuid("plan_id")
      .notNull()
      .references(() => investmentPlans.id, { onDelete: "restrict" }),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    dailyRateBps: integer("daily_rate_bps").notNull(),
    dailyPayoutCents: bigint("daily_payout_cents", { mode: "number" }).notNull(),
    durationDays: integer("duration_days").notNull(),
    earlyExitFeeBps: integer("early_exit_fee_bps").notNull().default(0),
    daysClaimed: integer("days_claimed").notNull().default(0),
    totalWithdrawnCents: bigint("total_withdrawn_cents", { mode: "number" })
      .notNull()
      .default(0),
    status: text("status").notNull().default("active"), // 'active' | 'completed' | 'withdrawn_early'
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastClaimedAt: timestamp("last_claimed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("investments_user_id_idx").on(table.userId),
    index("investments_status_idx").on(table.status),
  ]
);

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    investmentId: uuid("investment_id").references(() => investments.id, {
      onDelete: "set null",
    }),
    reference: text("reference").notNull().unique(),
    type: text("type").notNull(), // 'deposit' | 'investment' | 'daily_yield' | 'withdrawal' | 'capital_return'
    direction: text("direction").notNull(), // 'credit' | 'debit'
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    status: text("status").notNull().default("completed"), // 'completed' | 'pending' | 'failed'
    methodLabel: text("method_label").notNull(),
    description: text("description").notNull(),
    metadata: jsonb("metadata").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("transactions_user_id_idx").on(table.userId),
    index("transactions_created_at_idx").on(table.createdAt),
    index("transactions_type_idx").on(table.type),
  ]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull().default("renewal"), // 'renewal' | 'renewal_soon' | 'badge' | 'withdrawal' | 'system'
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link"),
    investmentId: uuid("investment_id").references(() => investments.id, {
      onDelete: "set null",
    }),
    dedupeKey: text("dedupe_key").unique(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("notifications_user_id_idx").on(table.userId),
    index("notifications_created_at_idx").on(table.createdAt),
    index("notifications_read_at_idx").on(table.readAt),
  ]
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("push_subscriptions_user_id_idx").on(table.userId)]
);

export const userBadges = pgTable(
  "user_badges",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    badgeId: text("badge_id").notNull(),
    earnedAt: timestamp("earned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    metadata: jsonb("metadata").notNull().default({}),
  },
  (table) => [
    index("user_badges_user_id_idx").on(table.userId),
    unique("user_badges_user_badge_unique").on(table.userId, table.badgeId),
  ]
);

export const learningProgress = pgTable(
  "learning_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    articleId: text("article_id").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    quizScore: integer("quiz_score").notNull().default(0),
    quizTotal: integer("quiz_total").notNull().default(0),
    quizPassed: boolean("quiz_passed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("learning_progress_user_id_idx").on(table.userId),
    unique("learning_progress_user_article_unique").on(
      table.userId,
      table.articleId
    ),
  ]
);

export type User = typeof users.$inferSelect;
export type SafeUser = Omit<
  User,
  "passwordHash" | "referralCode" | "referredByUserId" | "referralRewardedAt"
>;
export type InvestmentPlan = typeof investmentPlans.$inferSelect;
export type Investment = typeof investments.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type UserBadge = typeof userBadges.$inferSelect;
export type LearningProgress = typeof learningProgress.$inferSelect;
