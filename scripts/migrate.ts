/**
 * Apply the SQL migrations in ./drizzle to DATABASE_URL.
 *   npm run db:migrate            apply pending migrations
 *   npm run db:migrate -- --reset drop everything first (development only)
 */
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { closeDb, getDb } from '../src/lib/server/db';

const reset = process.argv.includes('--reset');

async function main() {
	const db = getDb();
	if (reset) {
		if (process.env.NODE_ENV === 'production') throw new Error('Refusing to reset in production');
		console.log('Dropping schema public and drizzle…');
		await db.execute(sql`drop schema if exists drizzle cascade`);
		await db.execute(sql`drop schema if exists public cascade`);
		await db.execute(sql`create schema public`);
	}
	await migrate(db, { migrationsFolder: './drizzle' });
	console.log('Migrations applied.');
}

main()
	.catch((err) => {
		console.error(err);
		process.exitCode = 1;
	})
	.finally(() => closeDb());
