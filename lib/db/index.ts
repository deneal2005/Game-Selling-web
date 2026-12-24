import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");

// Reuse the pool across hot reloads. prepare:false keeps transaction poolers such as Supabase's working.
const g = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
export const client = (g.pg ??= postgres(url, { prepare: false, max: 10, onnotice: () => {} }));
export const db = drizzle(client, { schema });
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export * from "./schema";
