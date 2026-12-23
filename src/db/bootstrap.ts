import path from "node:path";
import { isNotNull } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "@/db";
import { adminUsers } from "@/db/schema";
import { isEmpty, seedPresident, seedSampleData } from "./seed";

/** Any fixed number works; it only has to be the same in every instance. */
const LOCK_ID = 5_801_969;

async function prepare() {
  const client = await pool.connect();
  try {
    // Several server instances may start together. Only one prepares the database.
    await client.query("select pg_advisory_lock($1)", [LOCK_ID]);

    const { rows } = await client.query<{ tables: boolean; journal: boolean }>(`
      select to_regclass('public.volunteers') is not null as tables,
             to_regclass('drizzle.__drizzle_migrations') is not null as journal
    `);
    const { tables, journal } = rows[0];

    if (!tables && journal) {
      // The tables were dropped by hand, so the record of applied migrations is out of date.
      await client.query("drop table drizzle.__drizzle_migrations");
    }
    if (!tables || journal) {
      await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    }
    // Otherwise the schema was created with `drizzle-kit push`, which manages it from there.

    // Sample data only ever goes into a brand-new database: once someone can
    // sign in, an empty database means they cleared it on purpose.
    const [account] = await db
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(isNotNull(adminUsers.passwordHash))
      .limit(1);
    const brandNew = !account && (await isEmpty());

    await seedPresident();
    if (brandNew && process.env.SEED_SAMPLE_DATA !== "false") await seedSampleData();
  } finally {
    await client.query("select pg_advisory_unlock($1)", [LOCK_ID]).catch(() => undefined);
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
