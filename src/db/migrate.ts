import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { Pool } from "@neondatabase/serverless";
import { config } from "../config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function migrate() {
  if (!config.databaseUrl) {
    console.error("DATABASE_URL is required. Set it in .env");
    process.exit(1);
  }

  const schemaPath = join(__dirname, "../../db/schema.sql");
  const schema = readFileSync(schemaPath, "utf-8");
  const pool = new Pool({ connectionString: config.databaseUrl });

  const statements = schema
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("--"));

  for (const stmt of statements) {
    try {
      await pool.query(stmt);
      console.log("✓", stmt.slice(0, 60).replace(/\n/g, " ") + "...");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("already exists")) {
        console.log("⊘ skipped (exists):", stmt.slice(0, 40) + "...");
      } else {
        console.error("✗ failed:", stmt.slice(0, 80));
        console.error(msg);
      }
    }
  }

  await pool.end();
  console.log("\nMigration complete.");
}

migrate().catch(console.error);
