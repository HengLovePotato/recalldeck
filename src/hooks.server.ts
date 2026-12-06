import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { config } from '#lib/server/config.ts';
import { SESSION_COOKIE } from '#lib/server/auth/tokens.ts';
import { validateSession } from '#lib/server/services/auth.service.ts';

/** Pages that need a signed-in user. Everything else (landing, auth pages, API) is public here. */
const PROTECTED = ['/dashboard', '/decks', '/study', '/stats', '/settings'];

const isProtected = (path: string) => PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	event.locals.sessionToken = null;
	const { pathname } = event.url;

	// The REST API authenticates its own requests (bearer token or cookie).
	if (!pathname.startsWith('/api/')) {
		const token = event.cookies.get(SESSION_COOKIE);
		if (token) {
			const session = await validateSession(token);
			if (session) {
				event.locals.user = session.user;
				event.locals.sessionToken = token;
				if (session.renewed) {
					event.cookies.set(SESSION_COOKIE, token, {
						path: '/',
						httpOnly: true,
						sameSite: 'lax',
						secure: config().COOKIE_SECURE,
						expires: session.expiresAt
					});
				}
			} else {
				event.cookies.delete(SESSION_COOKIE, { path: '/' });
			}
		}

		if (!event.locals.user && isProtected(pathname)) {
			redirect(303, `/login?next=${encodeURIComponent(pathname + event.url.search)}`);
		}
	}

	const response = await resolve(event);
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
	return response;
};
