import { fail, redirect } from '@sveltejs/kit';
import { splitTags } from '#lib/validation.ts';
import { actionError, formObject, pageError, requireUser } from '#lib/server/forms.ts';
import {
	createCard,
	importCards,
	listCards,
	listTags,
	updateCard
} from '#lib/server/services/card.service.ts';
import { deleteDeck, getDeck, updateDeck } from '#lib/server/services/deck.service.ts';
import type { Actions, PageServerLoad } from './$types';

const PAGE_SIZE = 25;
const STATES = ['new', 'learning', 'review', 'relearning', 'suspended', 'due'] as const;

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const user = requireUser(locals);
	const q = url.searchParams.get('q')?.trim() || undefined;
	const stateParam = url.searchParams.get('state') ?? '';
	const state = (STATES as readonly string[]).includes(stateParam) ? stateParam : undefined;
	const tag = url.searchParams.get('tag') || undefined;
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	try {
		const [deck, cards, tags] = await Promise.all([
			getDeck(user.id, params.deckId),
			listCards(user.id, params.deckId, {
				q,
				state,
				tag,
				limit: PAGE_SIZE,
				offset: (page - 1) * PAGE_SIZE
			}),
			listTags(user.id, params.deckId)
		]);
		return {
			deck: {
				id: deck.id,
				name: deck.name,
				description: deck.description,
				color: deck.color,
				newPerDay: deck.newPerDay,
				reviewsPerDay: deck.reviewsPerDay,
				counts: deck.counts
			},
			cards: cards.items.map((c) => ({
				id: c.id,
				front: c.front,
				back: c.back,
				tags: c.tags,
				state: c.state,
				suspended: c.suspended,
				dueAt: c.dueAt.toISOString(),
				intervalDays: c.intervalDays
			})),
			total: cards.total,
			page,
			pageCount: Math.max(1, Math.ceil(cards.total / PAGE_SIZE)),
			filters: { q: q ?? '', state: state ?? '', tag: tag ?? '' },
			tags,
			created: url.searchParams.has('created')
		};
	} catch (err) {
		pageError(err);
	}
};

export const actions: Actions = {
	addCard: async ({ request, locals, params }) => {
		const user = requireUser(locals);
		const values = formObject(await request.formData());
		try {
			await createCard(user.id, params.deckId, {
				front: values.front,
				back: values.back,
				tags: splitTags(values.tags ?? '')
			});
		} catch (err) {
			return actionError(err, values, 'addCard');
		}
		return { form: 'addCard', success: true, message: 'Card added' };
	},

	importCsv: async ({ request, locals, params }) => {
		const user = requireUser(locals);
		const data = await request.formData();
		const pasted = data.get('csv');
		let csv = typeof pasted === 'string' ? pasted : '';
		const file = data.get('file');
		if (file instanceof File && file.size > 0) {
			if (file.size > 2_000_000)
				return fail(400, { form: 'importCsv', message: 'CSV must be at most 2 MB', errors: {} });
			csv = await file.text();
		}
		try {
			const result = await importCards(user.id, params.deckId, { csv });
			return { form: 'importCsv', success: true, result };
		} catch (err) {
			return actionError(err, { csv: csv.slice(0, 5000) }, 'importCsv');
		}
	},

	updateDeck: async ({ request, locals, params }) => {
		const user = requireUser(locals);
		const values = formObject(await request.formData());
		try {
			await updateDeck(user.id, params.deckId, values);
		} catch (err) {
			return actionError(err, values, 'updateDeck');
		}
		return { form: 'updateDeck', success: true, message: 'Deck settings saved' };
	},

	deleteDeck: async ({ request, locals, params }) => {
		const user = requireUser(locals);
		const data = await request.formData();
		if (data.get('confirm') !== 'yes') {
			return fail(400, {
				form: 'deleteDeck',
				message: 'Tick the box to confirm',
				errors: { confirm: 'Required' }
			});
		}
		try {
			await deleteDeck(user.id, params.deckId);
		} catch (err) {
			return actionError(err, {}, 'deleteDeck');
		}
		redirect(303, '/decks');
	},

	toggleSuspend: async ({ request, locals }) => {
		const user = requireUser(locals);
		const data = await request.formData();
		try {
			const cardId = data.get('cardId');
			await updateCard(user.id, typeof cardId === 'string' ? cardId : '', {
				suspended: data.get('suspended') === 'true'
			});
		} catch (err) {
			return actionError(err, {}, 'toggleSuspend');
		}
		return { form: 'toggleSuspend', success: true };
	}
};
