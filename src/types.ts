import { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "@/schema.ts";

export type Database = NodePgDatabase<typeof schema>;
