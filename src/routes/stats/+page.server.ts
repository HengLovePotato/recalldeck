import { pageError, requireUser } from '#lib/server/forms.ts';
import { listDecks } from '#lib/server/services/deck.service.ts';
import { getStats } from '#lib/server/services/stats.service.ts';
import type { PageServerLoad } from './$types';

const RANGES = [7, 30, 90] as const;

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = requireUser(locals);
	const daysParam = Number(url.searchParams.get('days'));
	const days = (RANGES as readonly number[]).includes(daysParam) ? daysParam : 30;
	const deckId = url.searchParams.get('deck') || undefined;
	try {
		const [stats, decks] = await Promise.all([
			getStats(user.id, { days, deckId }),
			listDecks(user.id)
		]);
		return {
			stats,
			days,
			ranges: RANGES,
			deckId: deckId ?? '',
			decks: decks.map((d) => ({ id: d.id, name: d.name }))
		};
	} catch (err) {
		pageError(err);
	}
};
