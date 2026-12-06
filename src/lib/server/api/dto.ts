/** Map database rows to JSON-safe API objects (dates → ISO strings, internal columns dropped). */
import type { Card, Deck, ReviewLog } from '../db/schema';
import type { PublicUser } from '../services/auth.service';
import type { DeckWithCounts } from '../services/deck.service';
import type { StudyState } from '../services/study.service';
import type { DECK_COLORS } from '../../validation';

type Color = (typeof DECK_COLORS)[number];
const iso = (d: Date) => d.toISOString();

export const userDto = (u: PublicUser) => ({
	id: u.id,
	email: u.email,
	displayName: u.displayName,
	timezone: u.timezone,
	dailyGoal: u.dailyGoal,
	createdAt: iso(u.createdAt)
});

export const deckDto = (d: Deck) => ({
	id: d.id,
	name: d.name,
	description: d.description,
	color: d.color as Color,
	newPerDay: d.newPerDay,
	reviewsPerDay: d.reviewsPerDay,
	createdAt: iso(d.createdAt),
	updatedAt: iso(d.updatedAt)
});

export const deckWithCountsDto = (d: DeckWithCounts) => ({ ...deckDto(d), counts: d.counts });

export const cardDto = (c: Card) => ({
	id: c.id,
	deckId: c.deckId,
	front: c.front,
	back: c.back,
	tags: c.tags,
	state: c.state,
	suspended: c.suspended,
	dueAt: iso(c.dueAt),
	intervalDays: c.intervalDays,
	easeFactor: c.easeFactor,
	reps: c.reps,
	lapses: c.lapses,
	lastReviewedAt: c.lastReviewedAt ? iso(c.lastReviewedAt) : null,
	createdAt: iso(c.createdAt),
	updatedAt: iso(c.updatedAt)
});

export const reviewLogDto = (l: ReviewLog) => ({
	id: l.id,
	cardId: l.cardId,
	rating: l.rating,
	stateBefore: l.stateBefore,
	stateAfter: l.stateAfter,
	intervalBefore: l.intervalBefore,
	intervalAfter: l.intervalAfter,
	easeBefore: l.easeBefore,
	easeAfter: l.easeAfter,
	durationMs: l.durationMs,
	reviewedAt: iso(l.reviewedAt)
});

export const studyStateDto = (s: StudyState) => ({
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
	nextLearningDueAt: s.nextLearningDueAt ? iso(s.nextLearningDueAt) : null,
	reviewedToday: s.reviewedToday
});
