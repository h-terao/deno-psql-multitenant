import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import {
  createUser,
  deleteUser,
  getUser,
  getUsers,
  updateUser,
} from "@/usecases/mod.ts";
import type { Database } from "@/types.ts";
import { headerValidator } from "./headerValidator.ts";

export const createUserRouter = (params: { db: Database }) => {
  const { db } = params;
  const app = new Hono();

  app.get(
    "/",
    headerValidator,
    zValidator(
      "query",
      z.object({
        offset: z.number().min(0).optional().default(0),
        limit: z.number().min(1).optional().default(10),
      }),
    ),
    async (c) => {
      const { offset, limit } = c.req.valid("query");
      const tenantId = c.req.valid("header")["X-Tenant-Id"];
      const users = await getUsers({ db, tenantId, offset, limit });
      return users.isOk()
        ? c.json(users.value)
        : new Response(c.error?.message, { status: 400 });
    },
  );

  app.get(
    "/:id",
    headerValidator,
    async (c) => {
      const userId = c.req.param("id");
      const tenantId = c.req.valid("header")["X-Tenant-Id"];
      const user = await getUser({ db, tenantId, userId });
      return user.isOk()
        ? c.json(user.value)
        : new Response(c.error?.message, { status: 404 });
    },
  );

  app.post(
    "/",
    headerValidator,
    zValidator(
      "json",
      z.object({
        name: z.string(),
      }),
    ),
    async (c) => {
      const user = {
        id: crypto.randomUUID(),
        ...c.req.valid("json"),
      };
      const tenantId = c.req.valid("header")["X-Tenant-Id"];
      const result = await createUser({ db, tenantId, user });
      return result.isOk()
        ? c.json(result.value, { status: 201 })
        : new Response(c.error?.message, { status: 400 });
    },
  );

  app.put(
    "/:id",
    headerValidator,
    zValidator(
      "json",
      z.object({
        name: z.string().optional(),
      }),
    ),
    async (c) => {
      const userId = c.req.param("id");
      const tenantId = c.req.valid("header")["X-Tenant-Id"];
      const updates = c.req.valid("json");
      const result = await updateUser({ db, tenantId, userId, updates });
      return result.isOk()
        ? c.json(result.value, { status: 202 })
        : new Response(c.error?.message, { status: 400 });
    },
  );

  app.delete(
    "/:id",
    headerValidator,
    async (c) => {
      const userId = c.req.param("id");
      const tenantId = c.req.valid("header")["X-Tenant-Id"];
      const result = await deleteUser({ db, tenantId, userId });
      return result.isOk()
        ? new Response(undefined, { status: 204 })
        : new Response(c.error?.message, { status: 400 });
    },
  );

  return app;
};
