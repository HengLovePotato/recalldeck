import { pageError, requireUser } from '#lib/server/forms.ts';
import { getStudyState } from '#lib/server/services/study.service.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const user = requireUser(locals);
	try {
		const s = await getStudyState(user.id, params.deckId);
		return {
			study: {
				deck: s.deck,
				counts: s.counts,
				card: s.card
					? {
							...s.card,
							intervals: {
								'1': s.card.intervals[1],
								'2': s.card.intervals[2],
								'3': s.card.intervals[3],
								'4': s.card.intervals[4]
							}
						}
					: null,
				nextLearningDueAt: s.nextLearningDueAt?.toISOString() ?? null,
				reviewedToday: s.reviewedToday
			}
		};
	} catch (err) {
		pageError(err);
	}
};
