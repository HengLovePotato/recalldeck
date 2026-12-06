/**
 * Study-queue policy: which card to show next and how many remain today.
 *
 * Order of priority (same idea as Anki):
 *   1. learning / relearning cards that are due (short-interval cards must not be skipped),
 *   2. review cards due before the end of the user's day, up to the daily review limit,
 *   3. new cards, up to the daily new-card limit.
 * If nothing else is left, a learning card due within LEARN_AHEAD_MINUTES is shown early
 * rather than making the learner wait for a timer.
 */

export const LEARN_AHEAD_MINUTES = 20;

export interface QueueCard {
	id: string;
	state: 'new' | 'learning' | 'review' | 'relearning';
	dueAt: Date;
	createdAt: Date;
}

export interface QueueLimits {
	newPerDay: number;
	reviewsPerDay: number;
	/** New cards already introduced today (first answer happened today). */
	newDoneToday: number;
	/** Review-state answers already given today. */
	reviewsDoneToday: number;
}

export interface QueueCounts {
	new: number;
	learning: number;
	review: number;
}

export interface QueueResult<T extends QueueCard> {
	next: T | null;
	counts: QueueCounts;
	/** When the next learning card becomes due, if the queue is empty only because of a timer. */
	nextLearningDueAt: Date | null;
}

const byDue = (a: QueueCard, b: QueueCard) => a.dueAt.getTime() - b.dueAt.getTime();
const byCreated = (a: QueueCard, b: QueueCard) => a.createdAt.getTime() - b.createdAt.getTime();

export function buildQueue<T extends QueueCard>(
	cards: readonly T[],
	limits: QueueLimits,
	now: Date,
	endOfDay: Date
): QueueResult<T> {
	const learnAhead = new Date(now.getTime() + LEARN_AHEAD_MINUTES * 60_000);
	const learning = cards
		.filter((c) => (c.state === 'learning' || c.state === 'relearning') && c.dueAt < endOfDay)
		.sort(byDue);
	const learningDueNow = learning.filter((c) => c.dueAt <= now);

	const reviewRoom = Math.max(0, limits.reviewsPerDay - limits.reviewsDoneToday);
	const reviews = cards
		.filter((c) => c.state === 'review' && c.dueAt < endOfDay)
		.sort(byDue)
		.slice(0, reviewRoom);

	const newRoom = Math.max(0, limits.newPerDay - limits.newDoneToday);
	const fresh = cards
		.filter((c) => c.state === 'new')
		.sort(byCreated)
		.slice(0, newRoom);

	const counts: QueueCounts = {
		new: fresh.length,
		learning: learning.length,
		review: reviews.length
	};

	const learningSoon = learning.find((c) => c.dueAt <= learnAhead) ?? null;
	const next = learningDueNow[0] ?? reviews[0] ?? fresh[0] ?? learningSoon;
	const waiting = next ? null : (learning[0]?.dueAt ?? null);

	return { next: next ?? null, counts, nextLearningDueAt: waiting };
}
