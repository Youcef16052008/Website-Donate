import path from "node:path";
import { isNotNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { pool } from "@/db";
import { adminUsers } from "@/db/schema";
import { isEmpty, seedPresident, seedSampleData } from "./seed";

/** Any fixed number works; it only has to be the same in every instance. */
const LOCK_ID = 5_801_969;

async function prepare() {
  const client = await pool.connect();
  try {
    // Neon's transaction pooler can route separate statements of a session to
    // different backends, so a session-level pg_advisory_lock can leak forever.
    // One explicit transaction keeps pg_advisory_xact_lock, migrations and seeds
    // on a single backend, and the lock is always released on COMMIT/ROLLBACK.
    await client.query("BEGIN");
    await client.query("set local lock_timeout = '15s'");
    await client.query("set local statement_timeout = '60s'");
    await client.query("select pg_advisory_xact_lock($1)", [LOCK_ID]);

    const { rows } = await client.query<{ tables: boolean; journal: boolean }>(`
      select to_regclass('public.volunteers') is not null as tables,
             to_regclass('drizzle.__drizzle_migrations') is not null as journal
    `);
    const { tables, journal } = rows[0];

    if (!tables && journal) {
      // The tables were dropped by hand, so the record of applied migrations is out of date.
      await client.query("drop table drizzle.__drizzle_migrations");
    }
    const txDb = drizzle(client);
    if (!tables || journal) {
      await migrate(txDb, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    }
    // Otherwise the schema was created with `drizzle-kit push`, which manages it from there.

    // Sample data only ever goes into a brand-new database: once someone can
    // sign in, an empty database means they cleared it on purpose.
    const [account] = await txDb
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(isNotNull(adminUsers.passwordHash))
      .limit(1);
    const brandNew = !account && (await isEmpty(txDb));

    await seedPresident(txDb);
    if (brandNew && process.env.SEED_SAMPLE_DATA !== "false") await seedSampleData(txDb);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

const state = globalThis as typeof globalThis & { __ajasDatabaseReady?: Promise<void> };

/** Creates tables and first-run data if needed. Safe to call often; retries after a failure. */
export function ensureDatabase(): Promise<void> {
  state.__ajasDatabaseReady ??= prepare().catch((error) => {
    state.__ajasDatabaseReady = undefined;
    throw error;
  });
  return state.__ajasDatabaseReady;
}
