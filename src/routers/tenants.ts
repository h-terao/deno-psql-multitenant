import { ResultAsync } from "neverthrow";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { Pool } from "pg";
import {
  createOrMigrateTenant,
  deleteTenant,
  getTenantIds,
} from "@/usecases/mod.ts";
import type { Database } from "@/types.ts";

export const createTenantRouter = (
  params: { pool: Pool; db: Database; migrationsFolder: string },
) => {
  const { pool, db, migrationsFolder } = params;
  const app = new Hono();

  app.get(
    "/",
    async (c) => {
      const result = await getTenantIds({ pool, db });
      return result.isOk()
        ? c.json(result.value, { status: 200 })
        : new Response(result.error?.message, { status: 400 });
    },
  );

  app.post(
    "/",
    zValidator(
      "json",
      z.object({
        tenantId: z.string().min(2).max(100),
      }),
    ),
    async (c) => {
      const { tenantId } = c.req.valid("json");
      const result = await createOrMigrateTenant({
        pool,
        tenantId,
        migrationsFolder,
      });
      return result.isOk()
        ? c.json(undefined, { status: 201 })
        : new Response(result.error?.message, { status: 400 });
    },
  );

  app.post(
    "/migrate",
    async () => {
      const result = await getTenantIds({ pool, db })
        .andThen(
          (tenantIds) =>
            ResultAsync.combineWithAllErrors(
              tenantIds.map((tenantId) =>
                createOrMigrateTenant({ pool, tenantId, migrationsFolder })
              ),
            ),
        );
      if (result.isOk()) {
        return new Response(undefined, { status: 204 });
      } else {
        const err = result.error;
        return err instanceof Error
          ? new Response(err.message, { status: 400 })
          : new Response(
            `Multiple errors found: ${err.map((e) => e.message).join("; ")}`,
            { status: 400 },
          );
      }
    },
  );

  app.delete(
    "/:id",
    async (c) => {
      const tenantId = c.req.param("id");
      const result = await deleteTenant({ pool, tenantId });
      return result.isOk()
        ? new Response(undefined, { status: 204 })
        : new Response(result.error?.message, { status: 400 });
    },
  );

  return app;
};
