import { error, redirect } from '@sveltejs/kit';
import { splitTags } from '#lib/validation.ts';
import { actionError, formObject, pageError, requireUser } from '#lib/server/forms.ts';
import {
	cardHistory,
	deleteCard,
	getCard,
	resetCard,
	updateCard
} from '#lib/server/services/card.service.ts';
import { getOwnedDeck } from '#lib/server/services/deck.service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const user = requireUser(locals);
	try {
		const [deck, card] = await Promise.all([
			getOwnedDeck(user.id, params.deckId),
			getCard(user.id, params.cardId)
		]);
		if (card.deckId !== deck.id) error(404, 'Card not found');
		const history = await cardHistory(user.id, card.id);
		return {
			deck: { id: deck.id, name: deck.name },
			card: {
				id: card.id,
				front: card.front,
				back: card.back,
				tags: card.tags,
				state: card.state,
				suspended: card.suspended,
				dueAt: card.dueAt.toISOString(),
				intervalDays: card.intervalDays,
				easeFactor: card.easeFactor,
				reps: card.reps,
				lapses: card.lapses,
				lastReviewedAt: card.lastReviewedAt?.toISOString() ?? null,
				createdAt: card.createdAt.toISOString()
			},
			history: history.map((h) => ({
				id: h.id,
				rating: h.rating,
				stateBefore: h.stateBefore,
				intervalAfter: h.intervalAfter,
				easeAfter: h.easeAfter,
				durationMs: h.durationMs,
				reviewedAt: h.reviewedAt.toISOString()
			}))
		};
	} catch (err) {
		pageError(err);
	}
};

export const actions: Actions = {
	save: async ({ request, locals, params }) => {
		const user = requireUser(locals);
		const values = formObject(await request.formData());
		try {
			await updateCard(user.id, params.cardId, {
				front: values.front,
				back: values.back,
				tags: splitTags(values.tags ?? '')
			});
		} catch (err) {
			return actionError(err, values, 'save');
		}
		return { form: 'save', success: true, message: 'Saved' };
	},
	toggleSuspend: async ({ request, locals, params }) => {
		const user = requireUser(locals);
		const data = await request.formData();
		await updateCard(user.id, params.cardId, { suspended: data.get('suspended') === 'true' });
		return { form: 'toggleSuspend', success: true };
	},
	reset: async ({ locals, params }) => {
		const user = requireUser(locals);
		await resetCard(user.id, params.cardId);
		return { form: 'reset', success: true, message: 'Progress reset — the card is new again' };
	},
	delete: async ({ locals, params }) => {
		const user = requireUser(locals);
		await deleteCard(user.id, params.cardId);
		redirect(303, `/decks/${params.deckId}`);
	}
};
