import { createRoute } from '@hono/zod-openapi';
import { sql } from 'drizzle-orm';
import { getDb } from '../../db';
import * as stats from '../../services/stats.service';
import { statsQuerySchema } from '../../../validation';
import { authed, createRouter, errorResponses, json } from '../context';
import { HealthSchema, StatsSchema } from '../schemas';

const router = createRouter();
export const API_VERSION = '0.1.0';

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/stats',
			tags: ['Stats'],
			summary: 'Streaks, daily reviews, retention, forecast and card maturity',
			request: { query: statsQuerySchema },
			responses: {
				200: json(StatsSchema, 'Statistics'),
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) => c.json(await stats.getStats(c.get('user').id, c.req.valid('query')), 200)
);

router.openapi(
	createRoute({
		method: 'get',
		path: '/health',
		tags: ['System'],
		summary: 'Liveness and database connectivity',
		responses: {
			200: json(HealthSchema, 'Healthy'),
			503: json(HealthSchema, 'Database unreachable')
		}
	}),
	async (c) => {
		try {
			await getDb().execute(sql`select 1`);
			return c.json({ status: 'ok' as const, database: 'up' as const, version: API_VERSION }, 200);
		} catch {
			return c.json(
				{ status: 'degraded' as const, database: 'down' as const, version: API_VERSION },
				503
			);
		}
	}
);

export default router;
