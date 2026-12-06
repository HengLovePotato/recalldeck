import { redirect } from '@sveltejs/kit';
import { actionError, formObject, safeNext, setSessionCookie } from '#lib/server/forms.ts';
import { login } from '#lib/server/services/auth.service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
	return { signedOut: url.searchParams.has('signedOut') };
};

export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const values = formObject(await request.formData());
		let session;
		try {
			session = await login(values, {
				ip: getClientAddress(),
				userAgent: request.headers.get('user-agent')
			});
		} catch (err) {
			return actionError(err, { email: values.email });
		}
		setSessionCookie(cookies, session.token, session.expiresAt);
		redirect(303, safeNext(url.searchParams.get('next')));
	}
};
