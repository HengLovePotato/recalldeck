import { ValidationError } from '#lib/server/errors.ts';
import { actionError, formObject, requireUser } from '#lib/server/forms.ts';
import { changePassword, getUser, updateProfile } from '#lib/server/services/auth.service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = await getUser(requireUser(locals).id);
	return {
		profile: {
			displayName: user.displayName,
			email: user.email,
			timezone: user.timezone,
			dailyGoal: user.dailyGoal
		}
	};
};

export const actions: Actions = {
	profile: async ({ request, locals }) => {
		const user = requireUser(locals);
		const values = formObject(await request.formData());
		try {
			await updateProfile(user.id, {
				displayName: values.displayName,
				timezone: values.timezone,
				dailyGoal: values.dailyGoal
			});
		} catch (err) {
			return actionError(err, values, 'profile');
		}
		return { form: 'profile', success: true, message: 'Profile saved' };
	},
	password: async ({ request, locals }) => {
		const user = requireUser(locals);
		const values = formObject(await request.formData());
		if (values.newPassword !== values.confirmPassword) {
			const issue = { path: 'confirmPassword', message: 'Passwords do not match' };
			return actionError(new ValidationError(issue.message, [issue]), {}, 'password');
		}
		try {
			await changePassword(user.id, values, locals.sessionToken);
		} catch (err) {
			return actionError(err, {}, 'password');
		}
		return {
			form: 'password',
			success: true,
			message: 'Password changed. Other devices were signed out.'
		};
	}
};
