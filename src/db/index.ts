import { readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const databaseConnectionUrl = new URL(databaseUrl);
if (
  databaseConnectionUrl.hostname.endsWith(".pooler.supabase.com") &&
  (databaseConnectionUrl.port === "" || databaseConnectionUrl.port === "5432")
) {
  databaseConnectionUrl.port = "6543";
}

const databaseSslCaConfig = process.env.DATABASE_SSL_CA?.trim();
const databaseSslCa = databaseSslCaConfig
  ? databaseSslCaConfig.includes("-----BEGIN CERTIFICATE-----")
    ? databaseSslCaConfig
    : readFileSync(databaseSslCaConfig, "utf8")
  : undefined;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseConnectionUrl.toString(),
    max: 1,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    allowExitOnIdle: true,
    ...(databaseSslCa ? { ssl: { ca: databaseSslCa, rejectUnauthorized: true } } : {}),
  });

globalForDb.__arenaNextJsPostgresqlPool = pool;

export const db = drizzle(pool, { schema });
