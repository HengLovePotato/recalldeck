import { and, asc, eq, gte, sql } from 'drizzle-orm';
import { getDb, type Executor } from '../db';
import { cards, decks, reviewLogs, users, type Deck } from '../db/schema';
import { todayBounds } from '../domain/time';
import { ConflictError, NotFoundError, isUniqueViolation } from '../errors';
import { deckInputSchema, deckUpdateSchema } from '../../validation';
import { parseOrThrow } from './validate';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID_RE.test(v);

export interface DeckCounts {
	total: number;
	new: number;
	learning: number;
	review: number;
	suspended: number;
	/** What the study queue will offer today after daily limits. */
	dueToday: { new: number; learning: number; review: number };
}

export type DeckWithCounts = Deck & { counts: DeckCounts };

/** Load a deck the user owns. Decks of other users are reported as not found (no existence leak). */
export async function getOwnedDeck(
	userId: string,
	deckId: string,
	db: Executor = getDb()
): Promise<Deck> {
	if (!isUuid(deckId)) throw new NotFoundError('Deck');
	const deck = await db.query.decks.findFirst({
		where: and(eq(decks.id, deckId), eq(decks.userId, userId))
	});
	if (!deck) throw new NotFoundError('Deck');
	return deck;
}

async function userTimezone(userId: string, db: Executor): Promise<string> {
	const row = await db.query.users.findFirst({
		where: eq(users.id, userId),
		columns: { timezone: true }
	});
	return row?.timezone ?? 'UTC';
}

/** Every deck of a user with card counts and what is due today, in one round-trip per aggregate. */
export async function listDecks(userId: string, now = new Date()): Promise<DeckWithCounts[]> {
	const db = getDb();
	const tz = await userTimezone(userId, db);
	const { start, end } = todayBounds(now, tz);

	const rows = await db
		.select({
			deck: decks,
			total: sql<number>`count(${cards.id})::int`,
			newCount: sql<number>`count(*) filter (where ${cards.state} = 'new' and not ${cards.suspended})::int`,
			learning: sql<number>`count(*) filter (where ${cards.state} in ('learning','relearning') and not ${cards.suspended})::int`,
			review: sql<number>`count(*) filter (where ${cards.state} = 'review' and not ${cards.suspended})::int`,
			suspended: sql<number>`count(*) filter (where ${cards.suspended})::int`,
			learningDue: sql<number>`count(*) filter (where ${cards.state} in ('learning','relearning') and not ${cards.suspended} and ${cards.dueAt} < ${end})::int`,
			reviewDue: sql<number>`count(*) filter (where ${cards.state} = 'review' and not ${cards.suspended} and ${cards.dueAt} < ${end})::int`
		})
		.from(decks)
		.leftJoin(cards, eq(cards.deckId, decks.id))
		.where(eq(decks.userId, userId))
		.groupBy(decks.id)
		.orderBy(asc(decks.name));

	const done = await todayDoneByDeck(db, userId, start);

	return rows.map((r) => {
		const d = done.get(r.deck.id) ?? { newDone: 0, reviewsDone: 0 };
		return {
			...r.deck,
			counts: {
				total: r.total,
				new: r.newCount,
				learning: r.learning,
				review: r.review,
				suspended: r.suspended,
				dueToday: {
					new: Math.min(r.newCount, Math.max(0, r.deck.newPerDay - d.newDone)),
					learning: r.learningDue,
					review: Math.min(r.reviewDue, Math.max(0, r.deck.reviewsPerDay - d.reviewsDone))
				}
			}
		};
	});
}

/** New cards introduced and review cards answered today, per deck. */
export async function todayDoneByDeck(
	db: Executor,
	userId: string,
	startOfToday: Date,
	deckId?: string
): Promise<Map<string, { newDone: number; reviewsDone: number }>> {
	const rows = await db
		.select({
			deckId: reviewLogs.deckId,
			newDone: sql<number>`count(distinct ${reviewLogs.cardId}) filter (where ${reviewLogs.stateBefore} = 'new')::int`,
			reviewsDone: sql<number>`count(*) filter (where ${reviewLogs.stateBefore} = 'review')::int`
		})
		.from(reviewLogs)
		.where(
			and(
				eq(reviewLogs.userId, userId),
				gte(reviewLogs.reviewedAt, startOfToday),
				deckId ? eq(reviewLogs.deckId, deckId) : undefined
			)
		)
		.groupBy(reviewLogs.deckId);
	return new Map(rows.map((r) => [r.deckId, { newDone: r.newDone, reviewsDone: r.reviewsDone }]));
}

export async function getDeck(
	userId: string,
	deckId: string,
	now = new Date()
): Promise<DeckWithCounts> {
	const deck = await getOwnedDeck(userId, deckId);
	const all = await listDecks(userId, now);
	const found = all.find((d) => d.id === deck.id);
	if (!found) throw new NotFoundError('Deck');
	return found;
}

export async function createDeck(userId: string, input: unknown): Promise<Deck> {
	const data = parseOrThrow(deckInputSchema, input);
	try {
		const [deck] = await getDb()
			.insert(decks)
			.values({ ...data, userId })
			.returning();
		return deck;
	} catch (err) {
		if (isUniqueViolation(err))
			throw new ConflictError(`You already have a deck named “${data.name}”`);
		throw err;
	}
}

export async function updateDeck(userId: string, deckId: string, input: unknown): Promise<Deck> {
	const data = parseOrThrow(deckUpdateSchema, input);
	const deck = await getOwnedDeck(userId, deckId);
	if (Object.keys(data).length === 0) return deck;
	try {
		const [updated] = await getDb()
			.update(decks)
			.set(data)
			.where(eq(decks.id, deck.id))
			.returning();
		return updated;
	} catch (err) {
		if (isUniqueViolation(err))
			throw new ConflictError(`You already have a deck named “${data.name}”`);
		throw err;
	}
}

export async function deleteDeck(userId: string, deckId: string): Promise<void> {
	const deck = await getOwnedDeck(userId, deckId);
	await getDb().delete(decks).where(eq(decks.id, deck.id));
}
