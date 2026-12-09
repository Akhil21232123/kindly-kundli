// Applies supabase/migrations/*.sql in order, once each, tracked in schema_migrations.
// Runs before `next build` on Vercel (DATABASE_URL must be set). Safe to re-run.
import { readdir, readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const clean = (raw) => raw && raw.trim().replace(/^['"]|['"]$/g, "").trim().replace(/([?&])pgbouncer=[^&]*&?/, "$1").replace(/[?&]$/, "");
const url = clean(process.env.DATABASE_URL);
if (!url) {
  console.log("[migrate] DATABASE_URL not set, skipping migrations");
  process.exit(0);
}
// Use the DIRECT/session connection for DDL if provided (pooler in transaction mode can't run some DDL)
const conn = clean(process.env.DATABASE_URL_MIGRATIONS) || url;
const dir = join(dirname(fileURLToPath(import.meta.url)), "../../../supabase/migrations");
const client = new pg.Client({ connectionString: conn, ssl: /localhost|\/tmp/.test(conn) ? undefined : { rejectUnauthorized: false } });

await client.connect();
try {
  await client.query(`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`);
  const done = new Set((await client.query(`select name from schema_migrations`)).rows.map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = await readFile(join(dir, f), "utf8");
    console.log(`[migrate] applying ${f}`);
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query(`insert into schema_migrations(name) values ($1)`, [f]);
      await client.query("commit");
    } catch (e) {
      await client.query("rollback");
      console.error(`[migrate] FAILED on ${f}:`, e.message);
      process.exit(1);
    }
  }
  console.log(`[migrate] up to date (${files.length} files)`);
} finally {
  await client.end();
}
