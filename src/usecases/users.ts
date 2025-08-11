import { errAsync, okAsync, ResultAsync } from "neverthrow";
import { asc, eq, sql } from "drizzle-orm";
import type { Database } from "@/types.ts";
import * as schema from "@/schema.ts";
import { getTenantName } from "./tenantUtils.ts";

const doTransaction = <T>(
  db: Database,
  tenantId: string,
  callback: (tx: Database) => ResultAsync<T, Error>,
): ResultAsync<T, Error> => {
  const tenantName = getTenantName(tenantId);
  return ResultAsync.fromPromise(
    db.transaction(async (tx) => {
      // Switch tenant
      await tx.execute(
        sql.raw(`SET search_path TO "${tenantName}"`),
      );

      const resp = await callback(tx);
      if (resp.isOk()) return resp.value;
      else throw resp.error;
    }),
    (err) =>
      err instanceof Error ? err : new Error(`Transaction failed: ${err}`),
  );
};

export const getUsers = (
  params: {
    db: Database;
    tenantId: string;
    offset: number;
    limit: number;
  },
) => {
  const { db, tenantId, offset, limit } = params;
  return doTransaction(db, tenantId, (tx) => {
    return ResultAsync.fromPromise(
      tx.query.users
        .findMany({
          orderBy: asc(schema.users.id),
          limit,
          offset,
        }),
      (err) => err instanceof Error ? err : new Error(`Query failed: ${err}`),
    );
  });
};

export const getUser = (
  params: {
    db: Database;
    tenantId: string;
    userId: string;
  },
) => {
  const { db, tenantId, userId } = params;
  return doTransaction(db, tenantId, (tx) => {
    return ResultAsync.fromPromise(
      tx.query.users
        .findFirst({ where: eq(schema.users.id, userId) }),
      (err) => err instanceof Error ? err : new Error(`Query failed: ${err}`),
    ).andThen((user) =>
      user
        ? okAsync(user)
        : errAsync(new Error(`User with id ${userId} not found`))
    );
  });
};

export const createUser = (
  params: {
    db: Database;
    tenantId: string;
    user: {
      id: string;
      name: string;
    };
  },
) => {
  const { db, tenantId, user } = params;
  return doTransaction(db, tenantId, (tx) => {
    return ResultAsync.fromPromise(
      tx
        .insert(schema.users)
        .values(user)
        .returning(),
      (err) => err instanceof Error ? err : new Error(`Query failed: ${err}`),
    ).andThen((users) =>
      users.length > 0
        ? okAsync(users[0])
        : errAsync(new Error(`Failed to create user ${user.id}`))
    );
  });
};

export const updateUser = (
  params: {
    db: Database;
    tenantId: string;
    userId: string;
    updates: Partial<{ name: string }>;
  },
) => {
  const { db, tenantId, userId, updates } = params;
  return doTransaction(db, tenantId, (tx) => {
    return ResultAsync.fromPromise(
      tx
        .update(schema.users)
        .set(updates)
        .where(eq(schema.users.id, userId))
        .returning(),
      (err) => err instanceof Error ? err : new Error(`Query failed: ${err}`),
    ).andThen((users) =>
      users.length > 0
        ? okAsync(users[0])
        : errAsync(new Error(`Failed to update user ${userId}`))
    );
  });
};

export const deleteUser = (
  params: {
    db: Database;
    tenantId: string;
    userId: string;
  },
) => {
  const { db, tenantId, userId } = params;
  return doTransaction(db, tenantId, (tx) => {
    return ResultAsync.fromPromise(
      tx.delete(schema.users).where(eq(schema.users.id, userId)).returning(),
      (err) => err instanceof Error ? err : new Error(`Query failed: ${err}`),
    ).andThen((rows) =>
      rows.length > 0
        ? okAsync(rows[0])
        : errAsync(new Error(`Failed to delete user ${userId}`))
    );
  });
};
