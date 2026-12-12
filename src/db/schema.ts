import {
  pgTable,
  uuid,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"), // 'user' | 'demo'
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
    .default("mobile_money"), // 'mobile_money' | 'sepa' | 'card'
  defaultPayoutLabel: text("default_payout_label")
    .notNull()
    .default("Mobile Money principal"),
  defaultPayoutValue: text("default_payout_value")
    .notNull()
    .default("+225 07 •• •• •• 48"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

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

export type User = typeof users.$inferSelect;
export type SafeUser = Omit<User, "passwordHash">;
export type InvestmentPlan = typeof investmentPlans.$inferSelect;
export type Investment = typeof investments.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
