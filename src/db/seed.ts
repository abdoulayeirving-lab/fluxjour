import "dotenv/config";
import { ensureSeeded } from "./seed-data";
import { pool } from "./index";

async function main() {
  const resetDemo = process.argv.includes("--reset-demo");
  console.log(
    resetDemo
      ? "Seeding FluxJour database (with demo FCFA reset)..."
      : "Seeding FluxJour database..."
  );
  await ensureSeeded(resetDemo);
  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
