import "dotenv/config";
import { readFileSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const databaseUri = new URL(databaseUrl);
const sslCaPath = process.env.DATABASE_SSL_CA;

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    host: databaseUri.hostname,
    port: databaseUri.port ? Number(databaseUri.port) : 5432,
    user: decodeURIComponent(databaseUri.username),
    password: decodeURIComponent(databaseUri.password),
    database: decodeURIComponent(databaseUri.pathname.slice(1)),
    ...(sslCaPath
      ? {
          ssl: {
            ca: readFileSync(sslCaPath, "utf8"),
            rejectUnauthorized: true,
          },
        }
      : {}),
  },
});
