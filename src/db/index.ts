import { readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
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
    connectionString: databaseUrl,
    ...(databaseSslCa ? { ssl: { ca: databaseSslCa, rejectUnauthorized: true } } : {}),
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool, { schema });
