import { readdir, readFile } from "node:fs/promises";
import { AsyncLocalStorage } from "node:async_hooks";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.SK_DB === "memory" ? "" : (process.env.DATABASE_URL?.trim() ?? "");
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
const memory = process.env.SK_DB === "memory" || process.env.NODE_ENV === "production";

type Actor = { id: string; role: string };
const actors = new AsyncLocalStorage<Actor>();

const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
  dbReady?: Promise<void>;
};

export function asActor<T>(actor: Actor, fn: () => Promise<T>): Promise<T> {
  return actors.run(actor, fn);
}

export function currentActor(): Actor {
  return actors.getStore() ?? { id: "", role: "anon" };
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  const actor = currentActor();
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    const client = await cache.dbPool.connect();
    try {
      await client.query("begin");
      await client.query("select set_config('app.user_id', $1, true)", [actor.id]);
      await client.query("select set_config('app.role', $1, true)", [actor.role]);
      await client.query("set local role app_user");
      const result = await client.query(text, params);
      await client.query("commit");
      return result.rows as T[];
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
  const db = await cache.dbLocal!;
  return db.transaction(async (tx) => {
    await tx.query("select set_config('app.user_id', $1, true)", [actor.id]);
    await tx.query("select set_config('app.role', $1, true)", [actor.role]);
    await tx.exec("set local role app_user");
    const result = await tx.query<T>(text, params);
    return result.rows;
  });
}

async function ready(): Promise<void> {
  if (databaseUrl !== "") return;
  const building = process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (process.env.NODE_ENV === "production" && !building && process.env.SK_DB !== "memory") {
    throw new Error("DATABASE_URL is required in production. Refusing to start with temporary in-memory storage.");
  }
  if (published && !building) {
    throw new Error("DATABASE_URL is not set: declare the database in cursor-app.json and publish again");
  }
  cache.dbReady ??= startLocal()
    .then((db) => {
      cache.dbLocal = Promise.resolve(db);
    })
    .catch((error: unknown) => {
      cache.dbReady = undefined;
      cache.dbLocal = undefined;
      throw error;
    });
  await cache.dbReady;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(memory ? undefined : ".pglite");
  try {
    await db.exec("create table if not exists schema_migrations (name text primary key)");
    const done = new Set((await db.query<{ name: string }>("select name from schema_migrations")).rows.map((row) => row.name));
    const files = (await readdir("migrations").catch(() => [])).filter((file) => file.endsWith(".sql")).sort();
    for (const file of files.filter((item) => !done.has(item))) {
      const migration = await readFile(`migrations/${file}`, "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

export async function resetDatabaseForTests(): Promise<void> {
  const existing = cache.dbLocal ? await cache.dbLocal.catch(() => undefined) : undefined;
  await existing?.close().catch(() => undefined);
  cache.dbLocal = undefined;
  cache.dbReady = undefined;
  cache.dbPool = undefined;
}
