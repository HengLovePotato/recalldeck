import { and, arrayContains, asc, desc, eq, ilike, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import { getDb, type Executor } from '../db';
import { cards, decks, reviewLogs, type Card } from '../db/schema';
import { parseCardCsv, toCsv } from '../domain/csv';
import { NotFoundError } from '../errors';
import {
	cardInputSchema,
	cardListQuerySchema,
	cardUpdateSchema,
	importSchema
} from '../../validation';
import { getOwnedDeck, isUuid } from './deck.service';
import { parseOrThrow } from './validate';

export interface CardPage {
	items: Card[];
	total: number;
	limit: number;
	offset: number;
}

/** Load a card whose deck the user owns. Other users' cards are reported as not found. */
export async function getOwnedCard(
	userId: string,
	cardId: string,
	db: Executor = getDb(),
	options: { forUpdate?: boolean } = {}
): Promise<Card> {
	if (!isUuid(cardId)) throw new NotFoundError('Card');
	const query = db
		.select({ card: cards })
		.from(cards)
		.innerJoin(decks, eq(decks.id, cards.deckId))
		.where(and(eq(cards.id, cardId), eq(decks.userId, userId)))
		.limit(1);
	const rows = options.forUpdate ? await query.for('update', { of: cards }) : await query;
	if (!rows[0]) throw new NotFoundError('Card');
	return rows[0].card;
}

function escapeLike(s: string): string {
	return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function listCards(
	userId: string,
	deckId: string,
	rawQuery: unknown,
	now = new Date()
): Promise<CardPage> {
	const q = parseOrThrow(cardListQuerySchema, rawQuery);
	const deck = await getOwnedDeck(userId, deckId);
	const filters: (SQL | undefined)[] = [eq(cards.deckId, deck.id)];
	if (q.q) {
		const pattern = `%${escapeLike(q.q)}%`;
		filters.push(or(ilike(cards.front, pattern), ilike(cards.back, pattern)));
	}
	if (q.tag) filters.push(arrayContains(cards.tags, [q.tag]));
	if (q.state === 'suspended') filters.push(eq(cards.suspended, true));
	else if (q.state === 'due')
		filters.push(eq(cards.suspended, false), ne(cards.state, 'new'), lte(cards.dueAt, now));
	else if (q.state) filters.push(eq(cards.state, q.state));

	const where = and(...filters);
	const db = getDb();
	const [items, [{ total }]] = await Promise.all([
		db
			.select()
			.from(cards)
			.where(where)
			.orderBy(desc(cards.createdAt), asc(cards.id))
			.limit(q.limit)
			.offset(q.offset),
		db
			.select({ total: sql<number>`count(*)::int` })
			.from(cards)
			.where(where)
	]);
	return { items, total, limit: q.limit, offset: q.offset };
}

export async function getCard(userId: string, cardId: string): Promise<Card> {
	return getOwnedCard(userId, cardId);
}

export async function createCard(userId: string, deckId: string, input: unknown): Promise<Card> {
	const data = parseOrThrow(cardInputSchema, input);
	const deck = await getOwnedDeck(userId, deckId);
	const [card] = await getDb()
		.insert(cards)
		.values({ ...data, deckId: deck.id })
		.returning();
	return card;
}

export async function updateCard(userId: string, cardId: string, input: unknown): Promise<Card> {
	const data = parseOrThrow(cardUpdateSchema, input);
	const card = await getOwnedCard(userId, cardId);
	if (Object.keys(data).length === 0) return card;
	const [updated] = await getDb().update(cards).set(data).where(eq(cards.id, card.id)).returning();
	return updated;
}

export async function deleteCard(userId: string, cardId: string): Promise<void> {
	const card = await getOwnedCard(userId, cardId);
	await getDb().delete(cards).where(eq(cards.id, card.id));
}

/** Forget all progress on a card and put it back in the new queue. History is kept. */
export async function resetCard(userId: string, cardId: string): Promise<Card> {
	const card = await getOwnedCard(userId, cardId);
	const [updated] = await getDb()
		.update(cards)
		.set({
			state: 'new',
			dueAt: new Date(),
			intervalDays: 0,
			easeFactor: 2500,
			stepIndex: 0,
			reps: 0,
			lapses: 0,
			lastReviewedAt: null
		})
		.where(eq(cards.id, card.id))
		.returning();
	return updated;
}

export interface ImportResult {
	imported: number;
	duplicates: number;
	errors: { line: number; message: string }[];
}

/** Import cards from CSV (front, back, tags). Cards whose front already exists in the deck are skipped. */
export async function importCards(
	userId: string,
	deckId: string,
	input: unknown
): Promise<ImportResult> {
	const { csv } = parseOrThrow(importSchema, input);
	const deck = await getOwnedDeck(userId, deckId);
	const parsed = parseCardCsv(csv);
	const db = getDb();

	const existing = await db
		.select({ front: sql<string>`lower(${cards.front})` })
		.from(cards)
		.where(eq(cards.deckId, deck.id));
	const seen = new Set(existing.map((r) => r.front));

	const fresh = parsed.cards.filter((c) => {
		const key = c.front.toLowerCase();
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});

	if (fresh.length > 0) {
		// Stagger created_at so imported cards are introduced in file order.
		const base = Date.now();
		await db.insert(cards).values(
			fresh.map((c, i) => ({
				...c,
				deckId: deck.id,
				createdAt: new Date(base + i),
				dueAt: new Date(base)
			}))
		);
	}
	return {
		imported: fresh.length,
		duplicates: parsed.cards.length - fresh.length,
		errors: parsed.errors
	};
}

export async function exportCards(
	userId: string,
	deckId: string
): Promise<{ filename: string; csv: string }> {
	const deck = await getOwnedDeck(userId, deckId);
	const rows = await getDb()
		.select({ front: cards.front, back: cards.back, tags: cards.tags })
		.from(cards)
		.where(eq(cards.deckId, deck.id))
		.orderBy(asc(cards.createdAt));
	const csv = toCsv([
		['front', 'back', 'tags'],
		...rows.map((r) => [r.front, r.back, r.tags.join(' ')])
	]);
	const slug =
		deck.name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '') || 'deck';
	return { filename: `${slug}.csv`, csv };
}

/** Distinct tags used in a deck, alphabetical. */
export async function listTags(userId: string, deckId: string): Promise<string[]> {
	const deck = await getOwnedDeck(userId, deckId);
	const rows = await getDb().execute<{ tag: string }>(
		sql`select distinct unnest(${cards.tags}) as tag from ${cards} where ${cards.deckId} = ${deck.id} order by tag`
	);
	return rows.rows.map((r) => r.tag);
}

export async function cardHistory(userId: string, cardId: string) {
	const card = await getOwnedCard(userId, cardId);
	return getDb()
		.select()
		.from(reviewLogs)
		.where(eq(reviewLogs.cardId, card.id))
		.orderBy(desc(reviewLogs.reviewedAt))
		.limit(100);
}
