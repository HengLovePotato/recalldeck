import { redirect } from '@sveltejs/kit';
import { actionError, formObject, requireUser } from '#lib/server/forms.ts';
import { createDeck, listDecks } from '#lib/server/services/deck.service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = requireUser(locals);
	const decks = await listDecks(user.id);
	return {
		welcome: url.searchParams.has('welcome'),
		decks: decks.map((d) => ({
			id: d.id,
			name: d.name,
			description: d.description,
			color: d.color,
			counts: d.counts
		}))
	};
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const user = requireUser(locals);
		const values = formObject(await request.formData());
		let id: string;
		try {
			id = (await createDeck(user.id, values)).id;
		} catch (err) {
			return actionError(err, values, 'create');
		}
		redirect(303, `/decks/${id}?created=1`);
	}
};
