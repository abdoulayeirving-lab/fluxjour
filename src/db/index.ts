import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as schema from "./schema";

const globalForDb = globalThis as typeof globalThis & {
  __fluxjourPglite?: PGlite;
};

const dataDir = path.join(process.cwd(), ".pglite", "fluxjour");
mkdirSync(path.dirname(dataDir), { recursive: true });

export const pglite =
  globalForDb.__fluxjourPglite ??
  new PGlite(dataDir);

if (process.env.NODE_ENV !== "production") {
  globalForDb.__fluxjourPglite = pglite;
}

export const db = drizzle(pglite, { schema });

export const pool = {
  end: () => pglite.close(),
};

const schemaSql = `
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'user',
  available_balance_cents bigint NOT NULL DEFAULT 0,
  daily_withdrawal_limit_cents bigint NOT NULL DEFAULT 5000000000,
  default_payout_type text NOT NULL DEFAULT 'mobile_money',
  default_payout_label text NOT NULL DEFAULT 'Mobile Money principal',
  default_payout_value text NOT NULL DEFAULT '+225 07 •• •• •• 48',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_uidx ON users(email);

CREATE TABLE IF NOT EXISTS investment_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  daily_rate_bps integer NOT NULL,
  duration_days integer NOT NULL,
  min_amount_cents bigint NOT NULL,
  max_amount_cents bigint NOT NULL,
  early_exit_fee_bps integer NOT NULL DEFAULT 0,
  risk_level text NOT NULL DEFAULT 'Modéré',
  liquidity_label text NOT NULL,
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES investment_plans(id) ON DELETE RESTRICT,
  amount_cents bigint NOT NULL,
  daily_rate_bps integer NOT NULL,
  daily_payout_cents bigint NOT NULL,
  duration_days integer NOT NULL,
  early_exit_fee_bps integer NOT NULL DEFAULT 0,
  days_claimed integer NOT NULL DEFAULT 0,
  total_withdrawn_cents bigint NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  last_claimed_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS investments_user_id_idx ON investments(user_id);
CREATE INDEX IF NOT EXISTS investments_status_idx ON investments(status);

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  investment_id uuid REFERENCES investments(id) ON DELETE SET NULL,
  reference text NOT NULL UNIQUE,
  type text NOT NULL,
  direction text NOT NULL,
  amount_cents bigint NOT NULL,
  status text NOT NULL DEFAULT 'completed',
  method_label text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS transactions_user_id_idx ON transactions(user_id);
CREATE INDEX IF NOT EXISTS transactions_created_at_idx ON transactions(created_at);
CREATE INDEX IF NOT EXISTS transactions_type_idx ON transactions(type);
`;

export const dbReady = pglite.exec(schemaSql);
