import { and, asc, eq, inArray, lt, sql } from 'drizzle-orm';
import { getDb } from '../db';
import { cards, reviewLogs, users, type Card, type Deck, type ReviewLog } from '../db/schema';
import { buildQueue, type QueueCounts } from '../domain/queue';
import { formatInterval, previewIntervals, schedule, type Rating } from '../domain/scheduler';
import { todayBounds } from '../domain/time';
import { ConflictError } from '../errors';
import { reviewInputSchema } from '../../validation';
import { getOwnedCard } from './card.service';
import { getOwnedDeck, todayDoneByDeck } from './deck.service';
import { parseOrThrow } from './validate';

export interface StudyCard {
	id: string;
	front: string;
	back: string;
	tags: string[];
	state: Card['state'];
	/** Label for each answer button, e.g. { 1: "1m", 2: "6m", 3: "10m", 4: "4d" }. */
	intervals: Record<Rating, string>;
}

export interface StudyState {
	deck: Pick<Deck, 'id' | 'name' | 'color' | 'newPerDay' | 'reviewsPerDay'>;
	counts: QueueCounts;
	card: StudyCard | null;
	nextLearningDueAt: Date | null;
	reviewedToday: number;
}

function toStudyCard(card: Card, now: Date): StudyCard {
	const preview = previewIntervals(card, now);
	return {
		id: card.id,
		front: card.front,
		back: card.back,
		tags: card.tags,
		state: card.state,
		intervals: {
			1: formatInterval(preview[1]),
			2: formatInterval(preview[2]),
			3: formatInterval(preview[3]),
			4: formatInterval(preview[4])
		}
	};
}

async function timezoneOf(userId: string): Promise<string> {
	const u = await getDb().query.users.findFirst({
		where: eq(users.id, userId),
		columns: { timezone: true }
	});
	return u?.timezone ?? 'UTC';
}

/**
 * What to study next in a deck. Only candidate cards are loaded: due learning/review cards
 * and the oldest new cards that fit within today's limits.
 */
export async function getStudyState(
	userId: string,
	deckId: string,
	now = new Date()
): Promise<StudyState> {
	const deck = await getOwnedDeck(userId, deckId);
	const db = getDb();
	const tz = await timezoneOf(userId);
	const { start, end } = todayBounds(now, tz);
	const done = (await todayDoneByDeck(db, userId, start, deck.id)).get(deck.id) ?? {
		newDone: 0,
		reviewsDone: 0
	};
	const newRoom = Math.max(0, deck.newPerDay - done.newDone);
	const reviewRoom = Math.max(0, deck.reviewsPerDay - done.reviewsDone);
	const active = and(eq(cards.deckId, deck.id), eq(cards.suspended, false));

	const [learning, reviews, fresh, [{ reviewedToday }]] = await Promise.all([
		db
			.select()
			.from(cards)
			.where(and(active, inArray(cards.state, ['learning', 'relearning']), lt(cards.dueAt, end)))
			.orderBy(asc(cards.dueAt)),
		db
			.select()
			.from(cards)
			.where(and(active, eq(cards.state, 'review'), lt(cards.dueAt, end)))
			.orderBy(asc(cards.dueAt))
			.limit(reviewRoom),
		db
			.select()
			.from(cards)
			.where(and(active, eq(cards.state, 'new')))
			.orderBy(asc(cards.createdAt), asc(cards.id))
			.limit(newRoom),
		db
			.select({ reviewedToday: sql<number>`count(*)::int` })
			.from(reviewLogs)
			.where(and(eq(reviewLogs.deckId, deck.id), sql`${reviewLogs.reviewedAt} >= ${start}`))
	]);

	const queue = buildQueue(
		[...learning, ...reviews, ...fresh],
		{
			newPerDay: deck.newPerDay,
			reviewsPerDay: deck.reviewsPerDay,
			newDoneToday: done.newDone,
			reviewsDoneToday: done.reviewsDone
		},
		now,
		end
	);

	return {
		deck: {
			id: deck.id,
			name: deck.name,
			color: deck.color,
			newPerDay: deck.newPerDay,
			reviewsPerDay: deck.reviewsPerDay
		},
		counts: queue.counts,
		card: queue.next ? toStudyCard(queue.next, now) : null,
		nextLearningDueAt: queue.nextLearningDueAt,
		reviewedToday
	};
}

export interface ReviewResult {
	card: Card;
	log: ReviewLog;
}

/**
 * Record an answer. The card row is locked (SELECT … FOR UPDATE) so two tabs answering the
 * same card can't both apply the scheduler to the same starting state.
 */
export async function reviewCard(
	userId: string,
	cardId: string,
	input: unknown,
	now = new Date(),
	random: () => number = Math.random
): Promise<ReviewResult> {
	const { rating, durationMs } = parseOrThrow(reviewInputSchema, input);
	return getDb().transaction(async (tx) => {
		const card = await getOwnedCard(userId, cardId, tx, { forUpdate: true });
		if (card.suspended) throw new ConflictError('Suspended cards cannot be reviewed');

		const next = schedule(card, rating, now, { random });
		const [updated] = await tx
			.update(cards)
			.set({ ...next, lastReviewedAt: now })
			.where(eq(cards.id, card.id))
			.returning();
		const [log] = await tx
			.insert(reviewLogs)
			.values({
				cardId: card.id,
				deckId: card.deckId,
				userId,
				rating,
				stateBefore: card.state,
				stateAfter: next.state,
				intervalBefore: card.intervalDays,
				intervalAfter: next.intervalDays,
				easeBefore: card.easeFactor,
				easeAfter: next.easeFactor,
				durationMs: durationMs ?? null,
				reviewedAt: now
			})
			.returning();
		return { card: updated, log };
	});
}
