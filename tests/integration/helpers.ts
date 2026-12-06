import { sql } from 'drizzle-orm';
import { afterAll, beforeEach } from 'vitest';
import { createApi } from '../../src/lib/server/api/app';
import { closeDb, getDb } from '../../src/lib/server/db';
import { authLimiter } from '../../src/lib/server/services/auth.service';

export const api = createApi();

export interface ApiResponse<T = any> {
	status: number;
	body: T;
	headers: Headers;
}

export async function call<T = any>(
	method: string,
	path: string,
	opts: { token?: string; body?: unknown; headers?: Record<string, string>; raw?: string } = {}
): Promise<ApiResponse<T>> {
	const headers: Record<string, string> = { ...opts.headers };
	if (opts.token) headers.authorization = `Bearer ${opts.token}`;
	let body: string | undefined;
	if (opts.raw !== undefined) body = opts.raw;
	else if (opts.body !== undefined) {
		body = JSON.stringify(opts.body);
		headers['content-type'] ??= 'application/json';
	}
	const res = await api.request(`/api/v1${path}`, { method, headers, body });
	const text = await res.text();
	let parsed: unknown = text;
	if (res.headers.get('content-type')?.includes('application/json') && text)
		parsed = JSON.parse(text);
	return { status: res.status, body: parsed as T, headers: res.headers };
}

let counter = 0;

export async function signup(
	overrides: Partial<{
		email: string;
		password: string;
		displayName: string;
		timezone: string;
	}> = {}
) {
	counter++;
	const body = {
		email: `user${counter}-${Date.now()}@example.com`,
		password: 'correct horse battery',
		displayName: `Test User ${counter}`,
		timezone: 'UTC',
		...overrides
	};
	const res = await call('POST', '/auth/signup', { body });
	if (res.status !== 201)
		throw new Error(`signup failed: ${res.status} ${JSON.stringify(res.body)}`);
	return {
		token: res.body.token as string,
		user: res.body.user,
		password: body.password,
		email: body.email
	};
}

export async function createDeck(token: string, body: Record<string, unknown> = {}) {
	const res = await call('POST', '/decks', { token, body: { name: `Deck ${++counter}`, ...body } });
	if (res.status !== 201)
		throw new Error(`createDeck failed: ${res.status} ${JSON.stringify(res.body)}`);
	return res.body;
}

export async function createCard(
	token: string,
	deckId: string,
	body: Record<string, unknown> = {}
) {
	const res = await call('POST', `/decks/${deckId}/cards`, {
		token,
		body: { front: `front ${++counter}`, back: `back ${counter}`, ...body }
	});
	if (res.status !== 201)
		throw new Error(`createCard failed: ${res.status} ${JSON.stringify(res.body)}`);
	return res.body;
}

/** Wipe all rows between tests (schema stays). */
export function useCleanDatabase() {
	beforeEach(async () => {
		await getDb().execute(
			sql`truncate table review_logs, cards, decks, sessions, users restart identity cascade`
		);
		authLimiter.reset();
	});
	afterAll(async () => {
		await closeDb();
	});
}

export const MISSING_ID = '00000000-0000-4000-8000-000000000000';
