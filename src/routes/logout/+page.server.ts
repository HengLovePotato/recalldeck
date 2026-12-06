import { redirect } from '@sveltejs/kit';
import { SESSION_COOKIE } from '#lib/server/auth/tokens.ts';
import { logout } from '#lib/server/services/auth.service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => redirect(303, '/');

export const actions: Actions = {
	default: async ({ locals, cookies }) => {
		await logout(locals.sessionToken);
		cookies.delete(SESSION_COOKIE, { path: '/' });
		redirect(303, '/login?signedOut=1');
	}
};
