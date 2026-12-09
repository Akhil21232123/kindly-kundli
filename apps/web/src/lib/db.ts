import "server-only";
import { Pool } from "pg";

// One pool per server process. Use Supabase's *pooler* connection string in prod.
const g = globalThis as unknown as { __pool?: Pool };
/** Tolerates common paste mistakes: surrounding quotes/spaces and Prisma's `pgbouncer=true` flag. */
export function cleanDbUrl(raw: string | undefined) {
  if (!raw) return raw;
  let u = raw.trim().replace(/^['"]|['"]$/g, "").trim();
  u = u.replace(/([?&])pgbouncer=[^&]*&?/, "$1").replace(/[?&]$/, "");
  return u;
}
const DB_URL = cleanDbUrl(process.env.DATABASE_URL);

export const pool =
  g.__pool ??
  new Pool({
    connectionString: DB_URL,
    max: 5,
    ssl: DB_URL?.includes("supabase") ? { rejectUnauthorized: false } : undefined,
  });
if (process.env.NODE_ENV !== "production") g.__pool = pool;

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const r = await pool.query(text, params);
  return r.rows as T[];
}
