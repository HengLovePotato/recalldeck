/** Helpers shared by SvelteKit form actions. */
import { error, fail, redirect, type Cookies } from '@sveltejs/kit';
import { config } from './config';
import { SESSION_COOKIE } from './auth/tokens';
import { AppError } from './errors';
import type { PublicUser } from './services/auth.service';

/** The signed-in user, or a redirect to /login (hooks already guard protected paths). */
export function requireUser(locals: App.Locals): PublicUser {
	if (!locals.user) redirect(303, '/login');
	return locals.user;
}

/** Turn FormData into a plain object; repeated keys become arrays. */
export function formObject(data: FormData): Record<string, string> {
	const out: Record<string, string> = {};
	for (const [key, value] of data) if (typeof value === 'string') out[key] = value;
	return out;
}

/**
 * Convert a service error into an ActionFailure carrying field errors and the submitted values,
 * so the form can re-render with messages. Unknown errors are re-thrown.
 */
export function actionError(err: unknown, values: Record<string, unknown> = {}, form?: string) {
	if (err instanceof AppError) {
		if (err.status === 404) error(404, err.message);
		const errors: Record<string, string> = {};
		for (const d of err.details ?? []) errors[d.path] ??= d.message;
		return fail(err.status, { form, message: err.message, errors, values });
	}
	throw err;
}

export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date) {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: config().COOKIE_SECURE,
		expires: expiresAt
	});
}

/** Only allow same-site relative redirects after sign-in. */
export function safeNext(next: string | null | undefined, fallback = '/dashboard'): string {
	if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\'))
		return fallback;
	return next;
}

/** Convert a service error that should be shown as an HTTP error page. */
export function pageError(err: unknown): never {
	if (err instanceof AppError) error(err.status, err.message);
	throw err;
}
