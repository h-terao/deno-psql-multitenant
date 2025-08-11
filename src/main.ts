import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@/schema.ts";
import { createTenantRouter, createUserRouter } from "./routers/mod.ts";

// Get environment variables
const { port, ...poolOption } = z.object({
  user: z.string().optional().default("postgres"),
  host: z.string(),
  password: z.string(),
  database: z.string().default("postgres"),
  port: z.coerce.number().default(5432),
}).parse({
  user: Deno.env.get("POSTGRES_USER"),
  host: Deno.env.get("POSTGRES_HOST"),
  password: Deno.env.get("POSTGRES_PASSWORD"),
  database: Deno.env.get("POSTGRES_DB"),
  port: Deno.env.get("PORT"),
});

// Create a PostgreSQL connection pool
const pool = new Pool(poolOption);
const db = drizzle(pool, { schema });
const migrationsFolder = "./drizzle";

// Define app
export const app = new Hono();
app.use("*", cors({ origin: "*" }));
app.route("/tenants", createTenantRouter({ pool, db, migrationsFolder }));
app.route("/users", createUserRouter({ db }));

// Signal Listener
Deno.addSignalListener("SIGINT", async () => {
  console.log("Shutting down gracefully...");
  await pool.end();
  Deno.exit(0);
});

// Serve app
Deno.serve({ port }, app.fetch);
