import { OpenAPIHono, type RouteConfig } from '@hono/zod-openapi';
import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { bearerToken, SESSION_COOKIE } from '../auth/tokens';
import { ForbiddenError, UnauthorizedError, ValidationError } from '../errors';
import { validateSession, type PublicUser } from '../services/auth.service';
import { flattenIssues } from '../../validation';
import { ErrorSchema } from './schemas';

export interface ApiEnv {
	Bindings: { clientIp?: string };
	Variables: { user: PublicUser; token: string; authVia: 'bearer' | 'cookie' };
}

/** A router whose request validation failures become our standard 400 error body. */
export function createRouter() {
	return new OpenAPIHono<ApiEnv>({
		defaultHook: (result) => {
			if (!result.success) {
				const details = flattenIssues(result.error);
				throw new ValidationError(details[0]?.message ?? 'Invalid request', details);
			}
		}
	});
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Authenticate with `Authorization: Bearer <token>` or the `rd_session` cookie.
 * Cookie-authenticated writes must come from the same origin (CSRF defence in depth on top of
 * SameSite=Lax cookies and the JSON content-type requirement).
 */
export const requireAuth = createMiddleware<ApiEnv>(async (c, next) => {
	const bearer = bearerToken(c.req.header('authorization'));
	const token = bearer ?? getCookie(c, SESSION_COOKIE) ?? null;
	const session = await validateSession(token);
	if (!session || !token) throw new UnauthorizedError();

	if (!bearer && !SAFE_METHODS.has(c.req.method)) {
		const origin = c.req.header('origin');
		const site = c.req.header('sec-fetch-site');
		const self = new URL(c.req.url).origin;
		if ((origin && origin !== self) || (site && site !== 'same-origin' && site !== 'none')) {
			throw new ForbiddenError('Cross-site request blocked');
		}
	}

	c.set('user', session.user);
	c.set('token', token);
	c.set('authVia', bearer ? 'bearer' : 'cookie');
	await next();
});

export const errorResponses = {
	400: { description: 'Invalid input', content: { 'application/json': { schema: ErrorSchema } } },
	401: { description: 'Not signed in', content: { 'application/json': { schema: ErrorSchema } } },
	404: {
		description: 'Not found (or not yours)',
		content: { 'application/json': { schema: ErrorSchema } }
	}
} as const;

/** Add authentication middleware + security requirement to a route definition. */
const security: Record<string, string[]>[] = [{ bearerAuth: [] }, { cookieAuth: [] }];

export function authed<R extends Omit<RouteConfig, 'middleware' | 'security'>>(route: R) {
	return { ...route, middleware: requireAuth, security };
}

export const json = <T>(schema: T, description: string) => ({
	description,
	content: { 'application/json': { schema } }
});
