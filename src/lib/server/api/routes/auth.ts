import { createRoute } from '@hono/zod-openapi';
import { deleteCookie, setCookie } from 'hono/cookie';
import type { Context } from 'hono';
import { config } from '../../config';
import { SESSION_COOKIE } from '../../auth/tokens';
import * as auth from '../../services/auth.service';
import {
	changePasswordSchema,
	loginSchema,
	signupSchema,
	updateProfileSchema
} from '../../../validation';
import { authed, createRouter, errorResponses, json, type ApiEnv } from '../context';
import { userDto } from '../dto';
import { ErrorSchema, SessionSchema, UserSchema } from '../schemas';

const router = createRouter();

function setSessionCookie(c: Context<ApiEnv>, token: string, expiresAt: Date) {
	setCookie(c, SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'Lax',
		secure: config().COOKIE_SECURE,
		expires: expiresAt
	});
}

const meta = (c: Context<ApiEnv>) => ({
	ip: c.env?.clientIp ?? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown',
	userAgent: c.req.header('user-agent') ?? null
});

const sessionDto = (s: auth.SessionResult) => ({
	user: userDto(s.user),
	token: s.token,
	expiresAt: s.expiresAt.toISOString()
});

router.openapi(
	createRoute({
		method: 'post',
		path: '/auth/signup',
		tags: ['Auth'],
		summary: 'Create an account and start a session',
		request: {
			body: { required: true, content: { 'application/json': { schema: signupSchema } } }
		},
		responses: {
			201: json(SessionSchema, 'Account created'),
			400: errorResponses[400],
			409: json(ErrorSchema, 'Email already registered'),
			429: json(ErrorSchema, 'Too many attempts')
		}
	}),
	async (c) => {
		const session = await auth.signup(c.req.valid('json'), meta(c));
		setSessionCookie(c, session.token, session.expiresAt);
		return c.json(sessionDto(session), 201);
	}
);

router.openapi(
	createRoute({
		method: 'post',
		path: '/auth/login',
		tags: ['Auth'],
		summary: 'Sign in with email and password',
		request: { body: { required: true, content: { 'application/json': { schema: loginSchema } } } },
		responses: {
			200: json(SessionSchema, 'Signed in'),
			400: errorResponses[400],
			401: json(ErrorSchema, 'Incorrect email or password'),
			429: json(ErrorSchema, 'Too many attempts')
		}
	}),
	async (c) => {
		const session = await auth.login(c.req.valid('json'), meta(c));
		setSessionCookie(c, session.token, session.expiresAt);
		return c.json(sessionDto(session), 200);
	}
);

router.openapi(
	createRoute(
		authed({
			method: 'post',
			path: '/auth/logout',
			tags: ['Auth'],
			summary: 'End the current session',
			responses: { 204: { description: 'Signed out' }, 401: errorResponses[401] }
		})
	),
	async (c) => {
		await auth.logout(c.get('token'));
		deleteCookie(c, SESSION_COOKIE, { path: '/' });
		return c.body(null, 204);
	}
);

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/auth/me',
			tags: ['Auth'],
			summary: 'The signed-in user',
			responses: { 200: json(UserSchema, 'Current user'), 401: errorResponses[401] }
		})
	),
	async (c) => c.json(userDto(await auth.getUser(c.get('user').id)), 200)
);

router.openapi(
	createRoute(
		authed({
			method: 'patch',
			path: '/auth/me',
			tags: ['Auth'],
			summary: 'Update name, time zone or daily goal',
			request: {
				body: { required: true, content: { 'application/json': { schema: updateProfileSchema } } }
			},
			responses: {
				200: json(UserSchema, 'Updated user'),
				400: errorResponses[400],
				401: errorResponses[401]
			}
		})
	),
	async (c) => c.json(userDto(await auth.updateProfile(c.get('user').id, c.req.valid('json'))), 200)
);

router.openapi(
	createRoute(
		authed({
			method: 'post',
			path: '/auth/password',
			tags: ['Auth'],
			summary: 'Change password (signs out all other sessions)',
			request: {
				body: { required: true, content: { 'application/json': { schema: changePasswordSchema } } }
			},
			responses: {
				204: { description: 'Password changed' },
				400: errorResponses[400],
				401: errorResponses[401]
			}
		})
	),
	async (c) => {
		await auth.changePassword(c.get('user').id, c.req.valid('json'), c.get('token'));
		return c.body(null, 204);
	}
);

export default router;
