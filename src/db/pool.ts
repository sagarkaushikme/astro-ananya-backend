import { neon } from "@neondatabase/serverless";
import { config } from "../config.js";

let sql: ReturnType<typeof neon> | null = null;

export function getDb() {
  if (!config.databaseUrl) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!sql) {
    sql = neon(config.databaseUrl);
  }
  return sql;
}

export async function query<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  const db = getDb();
  return db(strings, ...values) as Promise<T[]>;
}

export async function queryOne<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T | null> {
  const rows = await query<T>(strings, ...values);
  return rows[0] ?? null;
}
