import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { config } from '../config';
import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;
/** A database handle or an open transaction — services accept either. */
export type Executor = Database | Parameters<Parameters<Database['transaction']>[0]>[0];

let pool: pg.Pool | undefined;
let instance: Database | undefined;

export function getPool(): pg.Pool {
	pool ??= new pg.Pool({ connectionString: config().DATABASE_URL, max: 10 });
	return pool;
}

/** Lazily-created Drizzle client so `vite build` never opens a connection. */
export function getDb(): Database {
	instance ??= drizzle(getPool(), { schema });
	return instance;
}

export async function closeDb(): Promise<void> {
	await pool?.end();
	pool = undefined;
	instance = undefined;
}

export { schema };
