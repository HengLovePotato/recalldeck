/**
 * Runs once before the integration suite: rebuilds the test database from the migrations,
 * so the tests also prove that the migrations apply cleanly to an empty database.
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { sql } from 'drizzle-orm';
import pg from 'pg';

export default async function setup() {
	const url =
		process.env.TEST_DATABASE_URL ??
		'postgres://recalldeck:recalldeck@localhost:5432/recalldeck_test';
	if (!/test/i.test(new URL(url).pathname)) {
		throw new Error(`Refusing to wipe a database whose name doesn't contain "test": ${url}`);
	}
	const pool = new pg.Pool({ connectionString: url, max: 1 });
	const db = drizzle(pool);
	await db.execute(sql`drop schema if exists drizzle cascade`);
	await db.execute(sql`drop schema if exists public cascade`);
	await db.execute(sql`create schema public`);
	await migrate(db, { migrationsFolder: './drizzle' });
	await pool.end();
}
