import { HTTPException } from 'hono/http-exception';
import { AppError, RateLimitError } from '../errors';
import { createRouter } from './context';
import authRoutes from './routes/auth';
import cardRoutes from './routes/cards';
import deckRoutes from './routes/decks';
import statsRoutes, { API_VERSION } from './routes/stats';

export const API_BASE = '/api/v1';

/**
 * The REST API as a standalone Hono app. SvelteKit forwards /api/v1/* to it
 * (src/routes/api/v1/[...path]/+server.ts); tests call `app.request()` directly.
 */
export function createApi() {
	const app = createRouter().basePath(API_BASE);

	app.use('*', async (c, next) => {
		await next();
		c.header('cache-control', 'no-store');
	});

	app.route('/', authRoutes);
	app.route('/', deckRoutes);
	app.route('/', cardRoutes);
	app.route('/', statsRoutes);

	app.openAPIRegistry.registerComponent('securitySchemes', 'bearerAuth', {
		type: 'http',
		scheme: 'bearer',
		description: 'Token returned by /auth/login or /auth/signup'
	});
	app.openAPIRegistry.registerComponent('securitySchemes', 'cookieAuth', {
		type: 'apiKey',
		in: 'cookie',
		name: 'rd_session'
	});

	app.doc31('/openapi.json', {
		openapi: '3.1.0',
		info: {
			title: 'RecallDeck API',
			version: API_VERSION,
			description:
				'REST API for RecallDeck, a spaced-repetition flashcard app. Authenticate with a bearer token from `/auth/login`, or the `rd_session` cookie set by the same call.',
			license: { name: 'MIT', url: 'https://opensource.org/licenses/MIT' }
		},
		servers: [{ url: '/', description: 'Same origin as the web app' }],
		tags: [
			{ name: 'Auth', description: 'Accounts and sessions' },
			{ name: 'Decks', description: 'Deck management and daily limits' },
			{ name: 'Cards', description: 'Card CRUD, search, import and export' },
			{ name: 'Study', description: 'Study queue and reviews' },
			{ name: 'Stats', description: 'Progress statistics' },
			{ name: 'System', description: 'Operational endpoints' }
		]
	});

	app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Route not found' } }, 404));

	app.onError((err, c) => {
		if (err instanceof AppError) {
			if (err instanceof RateLimitError) c.header('retry-after', String(err.retryAfterSeconds));
			return c.json(err.toJSON(), err.status as 400);
		}
		if (err instanceof HTTPException && err.status < 500) {
			return c.json({ error: { code: 'validation_error', message: err.message } }, err.status);
		}
		console.error('[api] unhandled error', err);
		return c.json({ error: { code: 'internal_error', message: 'Something went wrong' } }, 500);
	});

	return app;
}

export type Api = ReturnType<typeof createApi>;

let singleton: Api | undefined;
export function getApi(): Api {
	singleton ??= createApi();
	return singleton;
}
