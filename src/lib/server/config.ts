import { existsSync } from 'node:fs';
import { z } from 'zod';

// Load a local .env in development (Node >= 21.7). In containers the variables come from
// the environment and no file exists, so this is a no-op there.
if (process.env.NODE_ENV !== 'production' && existsSync('.env')) {
	try {
		process.loadEnvFile('.env');
	} catch {
		// ignore malformed .env files; zod validation below reports missing values
	}
}

const schema = z.object({
	DATABASE_URL: z
		.string()
		.url()
		.default('postgres://recalldeck:recalldeck@localhost:5432/recalldeck'),
	SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
	COOKIE_SECURE: z
		.enum(['true', 'false', 'auto'])
		.default('auto')
		.transform((v) => (v === 'auto' ? process.env.NODE_ENV === 'production' : v === 'true')),
	AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(10),
	LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info')
});

export type AppConfig = z.infer<typeof schema>;

let cached: AppConfig | undefined;

/** Validated runtime configuration. Read lazily so builds don't need a database. */
export function config(): AppConfig {
	cached ??= schema.parse(process.env);
	return cached;
}

/** Test helper: forget the cached config after mutating process.env. */
export function resetConfig(): void {
	cached = undefined;
}
