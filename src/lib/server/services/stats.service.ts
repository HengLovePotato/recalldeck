import { and, eq, gte, sql } from 'drizzle-orm';
import { getDb } from '../db';
import { cards, decks, reviewLogs, users } from '../db/schema';
import { computeStreaks, type StreakSummary } from '../domain/streak';
import { addDaysToKey, dayKey, startOfDay } from '../domain/time';
import { UnauthorizedError } from '../errors';
import { statsQuerySchema } from '../../validation';
import { getOwnedDeck } from './deck.service';
import { parseOrThrow } from './validate';

export interface DayStat {
	date: string;
	reviews: number;
	correct: number;
	minutes: number;
}

export interface Stats {
	timezone: string;
	today: { date: string; reviews: number; goal: number; minutes: number };
	streak: StreakSummary;
	days: DayStat[];
	/** Share of review-state answers that weren't "Again" in the window ("true retention"). */
	retention: { answered: number; passed: number; rate: number | null };
	forecast: { date: string; due: number }[];
	cards: {
		new: number;
		learning: number;
		young: number;
		mature: number;
		suspended: number;
		total: number;
	};
	totals: { reviews: number; minutes: number };
}

/** A review card is "mature" once its interval reaches three weeks. */
export const MATURE_DAYS = 21;
const FORECAST_DAYS = 7;

export async function getStats(
	userId: string,
	rawQuery: unknown = {},
	now = new Date()
): Promise<Stats> {
	const { days, deckId } = parseOrThrow(statsQuerySchema, rawQuery);
	const db = getDb();
	const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
	if (!user) throw new UnauthorizedError();
	if (deckId) await getOwnedDeck(userId, deckId);

	const tz = user.timezone;
	const today = dayKey(now, tz);
	const firstDay = addDaysToKey(today, -(days - 1));
	const windowStart = startOfDay(firstDay, tz);
	const localDay = sql<string>`to_char(${reviewLogs.reviewedAt} at time zone ${tz}, 'YYYY-MM-DD')`;
	const logScope = and(
		eq(reviewLogs.userId, userId),
		deckId ? eq(reviewLogs.deckId, deckId) : undefined
	);

	const [studyDays, perDay, retentionRows, totalRows] = await Promise.all([
		db.selectDistinct({ day: localDay }).from(reviewLogs).where(logScope),
		db
			.select({
				day: localDay,
				reviews: sql<number>`count(*)::int`,
				correct: sql<number>`count(*) filter (where ${reviewLogs.rating} > 1)::int`,
				ms: sql<number>`coalesce(sum(${reviewLogs.durationMs}), 0)::bigint`
			})
			.from(reviewLogs)
			.where(and(logScope, gte(reviewLogs.reviewedAt, windowStart)))
			.groupBy(sql`1`), // ordinal: the expression has bound parameters
		db
			.select({
				answered: sql<number>`count(*)::int`,
				passed: sql<number>`count(*) filter (where ${reviewLogs.rating} > 1)::int`
			})
			.from(reviewLogs)
			.where(
				and(logScope, eq(reviewLogs.stateBefore, 'review'), gte(reviewLogs.reviewedAt, windowStart))
			),
		db
			.select({
				reviews: sql<number>`count(*)::int`,
				ms: sql<number>`coalesce(sum(${reviewLogs.durationMs}), 0)::bigint`
			})
			.from(reviewLogs)
			.where(logScope)
	]);

	const byDay = new Map(perDay.map((r) => [r.day, r]));
	const dayStats: DayStat[] = [];
	for (let i = 0; i < days; i++) {
		const date = addDaysToKey(firstDay, i);
		const r = byDay.get(date);
		dayStats.push({
			date,
			reviews: r?.reviews ?? 0,
			correct: r?.correct ?? 0,
			minutes: Math.round(Number(r?.ms ?? 0) / 60_000)
		});
	}

	// Card counts and the due forecast are scoped to the user's decks (or one deck).
	const cardScope = deckId
		? eq(cards.deckId, deckId)
		: sql`${cards.deckId} in (select ${decks.id} from ${decks} where ${decks.userId} = ${userId})`;
	const dueDay = sql<string>`to_char(greatest(${cards.dueAt}, ${now}) at time zone ${tz}, 'YYYY-MM-DD')`;
	const forecastEnd = startOfDay(addDaysToKey(today, FORECAST_DAYS), tz);

	const [cardRows, forecastRows] = await Promise.all([
		db
			.select({
				newCount: sql<number>`count(*) filter (where ${cards.state} = 'new' and not ${cards.suspended})::int`,
				learning: sql<number>`count(*) filter (where ${cards.state} in ('learning','relearning') and not ${cards.suspended})::int`,
				young: sql<number>`count(*) filter (where ${cards.state} = 'review' and ${cards.intervalDays} < ${MATURE_DAYS} and not ${cards.suspended})::int`,
				mature: sql<number>`count(*) filter (where ${cards.state} = 'review' and ${cards.intervalDays} >= ${MATURE_DAYS} and not ${cards.suspended})::int`,
				suspended: sql<number>`count(*) filter (where ${cards.suspended})::int`,
				total: sql<number>`count(*)::int`
			})
			.from(cards)
			.where(cardScope),
		db
			.select({ day: dueDay, due: sql<number>`count(*)::int` })
			.from(cards)
			.where(
				and(
					cardScope,
					eq(cards.suspended, false),
					sql`${cards.state} <> 'new'`,
					sql`${cards.dueAt} < ${forecastEnd}`
				)
			)
			.groupBy(sql`1`)
	]);

	const forecastMap = new Map(forecastRows.map((r) => [r.day, r.due]));
	const forecast = Array.from({ length: FORECAST_DAYS }, (_, i) => {
		const date = addDaysToKey(today, i);
		return { date, due: forecastMap.get(date) ?? 0 };
	});

	const todayStat = dayStats[dayStats.length - 1];
	const { answered, passed } = retentionRows[0];
	const c = cardRows[0];

	return {
		timezone: tz,
		today: {
			date: today,
			reviews: todayStat.reviews,
			goal: user.dailyGoal,
			minutes: todayStat.minutes
		},
		streak: computeStreaks(
			studyDays.map((d) => d.day),
			today
		),
		days: dayStats,
		retention: { answered, passed, rate: answered > 0 ? passed / answered : null },
		forecast,
		cards: {
			new: c.newCount,
			learning: c.learning,
			young: c.young,
			mature: c.mature,
			suspended: c.suspended,
			total: c.total
		},
		totals: { reviews: totalRows[0].reviews, minutes: Math.round(Number(totalRows[0].ms) / 60_000) }
	};
}
