import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL?.trim() ?? "";
const files = (await readdir("migrations").catch(() => [])).filter((file) => file.endsWith(".sql")).sort();
if (files.length === 0) {
  console.log("migrate: nothing to do");
  process.exit(0);
}
if (url === "") {
  if (process.env.GITHUB_ACTIONS === "true" && process.env.SKIP_DATABASE_MIGRATIONS === "true") {
    console.log("migrate: skipped by explicit build/test configuration");
    process.exit(0);
  }
  throw new Error("DATABASE_URL is required to apply production database migrations.");
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url });
await client.connect();
try {
  await client.query("set lock_timeout = '60s'");
  await client.query("select pg_advisory_lock(7272741)");
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((row) => row.name));
  for (const file of files.filter((item) => !done.has(item))) {
    const sql = await readFile(`migrations/${file}`, "utf8");
    // CREATE ROLE cannot run inside a transaction. Supabase rejects the whole
    // migration if that statement stays inside begin/commit.
    const role = sql.match(/do\s+\$\$[\s\S]*?create\s+role[\s\S]*?\$\$\s*;/i);
    const rest = role ? sql.replace(role[0], "") : sql;
    if (role) await client.query(role[0]);
    await client.query("begin");
    try {
      await client.query(rest);
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.log(`migrate: applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
} finally {
  await client.end();
}
