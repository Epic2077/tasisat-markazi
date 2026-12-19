import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

// Cached on globalThis so Next.js dev HMR and route handlers reuse one pool.
const globalForDb = globalThis as unknown as {
  __tasisatPool?: Pool;
  __tasisatDb?: Database;
};

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and point it at Postgres.",
    );
  }
  // Static generation runs many parallel workers; keep connections per worker
  // low so the total stays within small Postgres/Supabase connection limits.
  const max = process.env.NEXT_PHASE === "phase-production-build" ? 2 : 10;
  return new Pool({ connectionString, max });
}

export function getDb(): Database {
  if (!globalForDb.__tasisatDb) {
    const pool = globalForDb.__tasisatPool ?? createPool();
    globalForDb.__tasisatPool = pool;
    globalForDb.__tasisatDb = drizzle(pool, { schema });
  }
  return globalForDb.__tasisatDb;
}

export async function closeDb(): Promise<void> {
  if (globalForDb.__tasisatPool) {
    await globalForDb.__tasisatPool.end();
    globalForDb.__tasisatPool = undefined;
    globalForDb.__tasisatDb = undefined;
  }
}
