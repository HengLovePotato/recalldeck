import { describe, expect, it } from 'vitest';
import { call, signup, useCleanDatabase } from './helpers';

useCleanDatabase();

describe('POST /auth/signup', () => {
	it('creates an account, returns a token and sets an httpOnly session cookie', async () => {
		const res = await call('POST', '/auth/signup', {
			body: {
				email: '  Maya@Example.COM ',
				password: 'long enough pw',
				displayName: 'Maya',
				timezone: 'Asia/Kuala_Lumpur'
			}
		});
		expect(res.status).toBe(201);
		expect(res.body.user).toMatchObject({
			email: 'maya@example.com',
			displayName: 'Maya',
			timezone: 'Asia/Kuala_Lumpur',
			dailyGoal: 50
		});
		expect(res.body.user).not.toHaveProperty('passwordHash');
		expect(res.body.token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
		const cookie = res.headers.get('set-cookie') ?? '';
		expect(cookie).toContain('rd_session=');
		expect(cookie).toMatch(/HttpOnly/i);
		expect(cookie).toMatch(/SameSite=Lax/i);
	});

	it('rejects a duplicate email (case-insensitive) with 409', async () => {
		await signup({ email: 'dup@example.com' });
		const res = await call('POST', '/auth/signup', {
			body: { email: 'DUP@example.com', password: 'long enough pw', displayName: 'Other' }
		});
		expect(res.status).toBe(409);
		expect(res.body.error.code).toBe('conflict');
	});

	it('returns field-level validation errors', async () => {
		const res = await call('POST', '/auth/signup', {
			body: { email: 'not-an-email', password: 'short', displayName: '', timezone: 'Nowhere/City' }
		});
		expect(res.status).toBe(400);
		expect(res.body.error.code).toBe('validation_error');
		const paths = res.body.error.details.map((d: { path: string }) => d.path);
		expect(paths).toEqual(expect.arrayContaining(['email', 'password', 'displayName', 'timezone']));
	});

	it('rejects malformed JSON (400) and non-JSON bodies (415)', async () => {
		const bad = await call('POST', '/auth/signup', {
			raw: '{oops',
			headers: { 'content-type': 'application/json' }
		});
		expect(bad.status).toBe(400);
		const form = await call('POST', '/auth/signup', {
			raw: 'email=a@b.co',
			headers: { 'content-type': 'application/x-www-form-urlencoded' }
		});
		expect(form.status).toBe(415);
	});
});

describe('POST /auth/login', () => {
	it('signs in with the right password', async () => {
		const u = await signup();
		const res = await call('POST', '/auth/login', {
			body: { email: u.email, password: u.password }
		});
		expect(res.status).toBe(200);
		expect(res.body.user.id).toBe(u.user.id);
		expect(res.body.token).not.toBe(u.token);
	});

	it('returns the same 401 for a wrong password and an unknown email', async () => {
		const u = await signup();
		const wrong = await call('POST', '/auth/login', {
			body: { email: u.email, password: 'nope nope nope' }
		});
		const unknown = await call('POST', '/auth/login', {
			body: { email: 'ghost@example.com', password: 'nope nope nope' }
		});
		expect(wrong.status).toBe(401);
		expect(unknown.status).toBe(401);
		expect(wrong.body.error.message).toBe(unknown.body.error.message);
	});
});

describe('session handling', () => {
	it('authenticates /auth/me with a bearer token or the cookie', async () => {
		const u = await signup();
		const bearer = await call('GET', '/auth/me', { token: u.token });
		expect(bearer.status).toBe(200);
		expect(bearer.body.email).toBe(u.email);
		const cookie = await call('GET', '/auth/me', { headers: { cookie: `rd_session=${u.token}` } });
		expect(cookie.status).toBe(200);
	});

	it('rejects missing and bogus tokens', async () => {
		expect((await call('GET', '/auth/me')).status).toBe(401);
		expect((await call('GET', '/auth/me', { token: 'x'.repeat(43) })).status).toBe(401);
	});

	it('invalidates the token on logout', async () => {
		const u = await signup();
		expect((await call('POST', '/auth/logout', { token: u.token })).status).toBe(204);
		expect((await call('GET', '/auth/me', { token: u.token })).status).toBe(401);
	});

	it('blocks cross-site writes made with the session cookie', async () => {
		const u = await signup();
		const res = await call('POST', '/decks', {
			body: { name: 'Sneaky' },
			headers: { cookie: `rd_session=${u.token}`, origin: 'https://evil.example' }
		});
		expect(res.status).toBe(403);
		const ok = await call('POST', '/decks', {
			body: { name: 'Legit' },
			headers: { cookie: `rd_session=${u.token}`, origin: 'http://localhost' }
		});
		expect(ok.status).toBe(201);
	});
});

describe('profile and password', () => {
	it('updates the profile and validates the time zone and goal', async () => {
		const u = await signup();
		const ok = await call('PATCH', '/auth/me', {
			token: u.token,
			body: { displayName: 'Renamed', timezone: 'Europe/Berlin', dailyGoal: 80 }
		});
		expect(ok.status).toBe(200);
		expect(ok.body).toMatchObject({
			displayName: 'Renamed',
			timezone: 'Europe/Berlin',
			dailyGoal: 80
		});
		const bad = await call('PATCH', '/auth/me', {
			token: u.token,
			body: { timezone: 'Mars/Base', dailyGoal: 0 }
		});
		expect(bad.status).toBe(400);
	});

	it('changes the password and revokes other sessions but keeps the current one', async () => {
		const u = await signup();
		const other = await call('POST', '/auth/login', {
			body: { email: u.email, password: u.password }
		});

		const wrong = await call('POST', '/auth/password', {
			token: u.token,
			body: { currentPassword: 'not it at all', newPassword: 'a brand new password' }
		});
		expect(wrong.status).toBe(400);
		expect(wrong.body.error.details[0].path).toBe('currentPassword');

		const res = await call('POST', '/auth/password', {
			token: u.token,
			body: { currentPassword: u.password, newPassword: 'a brand new password' }
		});
		expect(res.status).toBe(204);
		expect((await call('GET', '/auth/me', { token: u.token })).status).toBe(200);
		expect((await call('GET', '/auth/me', { token: other.body.token })).status).toBe(401);

		const login = await call('POST', '/auth/login', {
			body: { email: u.email, password: 'a brand new password' }
		});
		expect(login.status).toBe(200);
	});
});

describe('system routes', () => {
	it('reports health without authentication', async () => {
		const res = await call('GET', '/health');
		expect(res.status).toBe(200);
		expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
	});

	it('serves the OpenAPI document', async () => {
		const res = await call('GET', '/openapi.json');
		expect(res.status).toBe(200);
		expect(res.body.openapi).toBe('3.1.0');
		expect(Object.keys(res.body.paths)).toContain('/api/v1/cards/{cardId}/review');
	});

	it('returns JSON 404s for unknown routes', async () => {
		const res = await call('GET', '/nope');
		expect(res.status).toBe(404);
		expect(res.body.error.code).toBe('not_found');
	});
});
