import { okAsync, ResultAsync } from "neverthrow";
import { Pool } from "pg";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Database } from "@/types.ts";
import { getTenantId, getTenantName, TENANT_NAME_LIKE } from "./tenantUtils.ts";

export const getTenantIds = (
  params: {
    pool: Pool;
    db: Database;
  },
) => {
  const { db } = params;
  return ResultAsync.fromPromise(
    db.execute<{ name: string }>(
      sql<{ name: string }>`
        SELECT nspname AS name
        FROM pg_namespace
        WHERE nspname LIKE ${sql.identifier(TENANT_NAME_LIKE)}
          AND nspname NOT LIKE 'pg_%'
          AND nspname NOT IN ('public', 'information_schema')
        ORDER BY nspname
      `,
    ),
    (err) => err instanceof Error ? err : new Error(`Query failed: ${err}`),
  ).andThen(({ rows }) => okAsync(rows.map((r) => getTenantId(r.name))));
};

export const createOrMigrateTenant = (
  params: {
    pool: Pool;
    tenantId: string;
    migrationsFolder: string;
  },
) => {
  const { pool, tenantId, migrationsFolder } = params;
  const tenantName = getTenantName(tenantId);

  const f = async () => {
    const client = await pool.connect();
    const db = drizzle(client);

    try {
      await db.execute(
        sql`select pg_advisory_lock(hashtext(${tenantName}), 0)`,
      );

      await db.execute(
        sql`CREATE SCHEMA IF NOT EXISTS ${sql.identifier(tenantName)}`,
      );

      await db.execute(
        sql`SET search_path TO ${sql.identifier(tenantName)}`,
      );

      // Run migrations in the tenant schema
      await migrate(db, {
        migrationsFolder,
        migrationsSchema: tenantName,
      });
    } finally {
      client.release();
    }
  };

  return ResultAsync.fromPromise(
    f(),
    (err) => err instanceof Error ? err : new Error(`Migration failed: ${err}`),
  );
};

export const deleteTenant = (
  params: {
    pool: Pool;
    tenantId: string;
  },
) => {
  const { pool, tenantId } = params;
  const tenantName = getTenantName(tenantId);

  const f = async () => {
    const client = await pool.connect();
    try {
      await client.query(
        `DROP SCHEMA IF EXISTS ${sql.identifier(tenantName)} CASCADE`,
      );
    } finally {
      client.release();
    }
  };

  return ResultAsync.fromPromise(
    f(),
    (err) =>
      err instanceof Error ? err : new Error(`Drop schema failed: ${err}`),
  );
};
