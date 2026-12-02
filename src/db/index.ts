import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import dns from 'node:dns';
import * as schema from './schema.js';
import dotenv from 'dotenv';
dotenv.config();

dns.setDefaultResultOrder('ipv4first');

declare global {
  var _postgresPool: Pool | undefined;
}

export function extractPgErrorDetails(err: any) {
  const cause = err?.cause || err;
  return {
    message: err?.message || String(err),
    causeMessage: cause !== err ? cause?.message : undefined,
    code: cause?.code || err?.code,
    detail: cause?.detail || err?.detail,
    hint: cause?.hint || err?.hint,
    constraint: cause?.constraint || err?.constraint,
    table: cause?.table || err?.table,
    column: cause?.column || err?.column,
    stack: err?.stack,
  };
}

export function logDbError(context: string, err: any): void {
  const info = extractPgErrorDetails(err);
  console.error(`${context}:`, {
    message: info.causeMessage || info.message,
    drizzleMessage: info.causeMessage ? info.message : undefined,
    code: info.code,
    detail: info.detail,
    hint: info.hint,
    constraint: info.constraint,
    table: info.table,
    column: info.column,
  });
  if (info.stack) {
    console.error(`${context} stack:`, info.stack);
  }
}

export const createPool = () => {
  if (!global._postgresPool) {
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
      console.warn("DATABASE_URL is not set. Database operations will fail if executed.");
    }

    const useSsl =
      Boolean(dbUrl) &&
      !dbUrl!.includes('sslmode=disable') &&
      (dbUrl!.includes('supabase') || dbUrl!.includes('sslmode=require'));

    global._postgresPool = new Pool({
      connectionString: dbUrl,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export async function closePool(): Promise<void> {
  if (global._postgresPool) {
    await global._postgresPool.end();
    global._postgresPool = undefined;
  }
}

const pool = createPool();

export const db = drizzle(pool, { schema });
