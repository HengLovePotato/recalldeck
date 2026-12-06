import { describe, expect, it } from 'vitest';
import { buildQueue, type QueueCard, type QueueLimits } from './queue';

const NOW = new Date('2026-12-07T09:00:00Z');
const END = new Date('2026-12-07T16:00:00Z');
const at = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

let seq = 0;
function c(state: QueueCard['state'], dueInMinutes: number, createdMinutesAgo = 0): QueueCard {
	seq++;
	return { id: `c${seq}`, state, dueAt: at(dueInMinutes), createdAt: at(-createdMinutesAgo) };
}

const limits: QueueLimits = {
	newPerDay: 2,
	reviewsPerDay: 10,
	newDoneToday: 0,
	reviewsDoneToday: 0
};

describe('buildQueue', () => {
	it('shows due learning cards before reviews and new cards', () => {
		const learning = c('learning', -1);
		const review = c('review', -60);
		const fresh = c('new', 0, 100);
		const q = buildQueue([fresh, review, learning], limits, NOW, END);
		expect(q.next?.id).toBe(learning.id);
		expect(q.counts).toEqual({ new: 1, learning: 1, review: 1 });
	});

	it('shows the most overdue review first, then new cards oldest first', () => {
		const r1 = c('review', -10);
		const r2 = c('review', -500);
		expect(buildQueue([r1, r2], limits, NOW, END).next?.id).toBe(r2.id);

		const n1 = c('new', 0, 5);
		const n2 = c('new', 0, 50);
		expect(buildQueue([n1, n2], limits, NOW, END).next?.id).toBe(n2.id);
	});

	it('counts reviews due later today but not tomorrow', () => {
		const later = c('review', 120);
		const tomorrow = c('review', 60 * 24);
		const q = buildQueue([later, tomorrow], limits, NOW, END);
		expect(q.counts.review).toBe(1);
		expect(q.next?.id).toBe(later.id);
	});

	it('applies the daily new-card and review limits, minus what was done today', () => {
		const cards = [
			c('new', 0, 3),
			c('new', 0, 2),
			c('new', 0, 1),
			c('review', -5),
			c('review', -4)
		];
		const q = buildQueue(
			cards,
			{ newPerDay: 2, reviewsPerDay: 3, newDoneToday: 1, reviewsDoneToday: 2 },
			NOW,
			END
		);
		expect(q.counts).toEqual({ new: 1, learning: 0, review: 1 });
	});

	it('never lets the remaining limits go negative', () => {
		const q = buildQueue(
			[c('new', 0)],
			{ newPerDay: 5, reviewsPerDay: 5, newDoneToday: 9, reviewsDoneToday: 9 },
			NOW,
			END
		);
		expect(q.counts.new).toBe(0);
		expect(q.next).toBeNull();
	});

	it('learns ahead when only a learning card due within 20 minutes remains', () => {
		const soon = c('learning', 8);
		expect(buildQueue([soon], limits, NOW, END).next?.id).toBe(soon.id);
	});

	it('reports when the next learning card is due if it is further away', () => {
		const later = c('relearning', 45);
		const q = buildQueue([later], limits, NOW, END);
		expect(q.next).toBeNull();
		expect(q.nextLearningDueAt).toEqual(later.dueAt);
		expect(q.counts.learning).toBe(1);
	});

	it('returns an empty result for an empty deck', () => {
		const q = buildQueue([], limits, NOW, END);
		expect(q).toEqual({
			next: null,
			counts: { new: 0, learning: 0, review: 0 },
			nextLearningDueAt: null
		});
	});
});
