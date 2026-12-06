import { redirect } from '@sveltejs/kit';
import { actionError, formObject, setSessionCookie } from '#lib/server/forms.ts';
import { signup } from '#lib/server/services/auth.service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/dashboard');
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const values = formObject(await request.formData());
		let session;
		try {
			session = await signup(
				{ ...values, timezone: values.timezone || 'UTC' },
				{ ip: getClientAddress(), userAgent: request.headers.get('user-agent') }
			);
		} catch (err) {
			return actionError(err, { email: values.email, displayName: values.displayName });
		}
		setSessionCookie(cookies, session.token, session.expiresAt);
		redirect(303, '/decks?welcome=1');
	}
};
