import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	integer,
	pgEnum,
	pgTable,
	smallint,
	text,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';

export const CARD_STATES = ['new', 'learning', 'review', 'relearning'] as const;
export const cardState = pgEnum('card_state', CARD_STATES);

const timestamps = {
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date())
};

export const users = pgTable(
	'users',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		email: text('email').notNull(),
		displayName: text('display_name').notNull(),
		passwordHash: text('password_hash').notNull(),
		timezone: text('timezone').notNull().default('UTC'),
		dailyGoal: integer('daily_goal').notNull().default(50),
		...timestamps
	},
	(t) => [
		uniqueIndex('users_email_key').on(t.email),
		check('users_email_lowercase', sql`${t.email} = lower(${t.email})`),
		check('users_daily_goal_range', sql`${t.dailyGoal} between 1 and 1000`)
	]
);

export const sessions = pgTable(
	'sessions',
	{
		/** SHA-256 of the bearer token; the raw token is never stored. */
		id: text('id').primaryKey(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		userAgent: text('user_agent'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [
		index('sessions_user_id_idx').on(t.userId),
		index('sessions_expires_at_idx').on(t.expiresAt)
	]
);

export const decks = pgTable(
	'decks',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description').notNull().default(''),
		color: text('color').notNull().default('indigo'),
		newPerDay: integer('new_per_day').notNull().default(20),
		reviewsPerDay: integer('reviews_per_day').notNull().default(200),
		...timestamps
	},
	(t) => [
		uniqueIndex('decks_user_id_name_key').on(t.userId, t.name),
		check('decks_new_per_day_range', sql`${t.newPerDay} between 0 and 500`),
		check('decks_reviews_per_day_range', sql`${t.reviewsPerDay} between 0 and 5000`)
	]
);

export const cards = pgTable(
	'cards',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		deckId: uuid('deck_id')
			.notNull()
			.references(() => decks.id, { onDelete: 'cascade' }),
		front: text('front').notNull(),
		back: text('back').notNull(),
		tags: text('tags')
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
		state: cardState('state').notNull().default('new'),
		suspended: boolean('suspended').notNull().default(false),
		dueAt: timestamp('due_at', { withTimezone: true }).notNull().defaultNow(),
		intervalDays: integer('interval_days').notNull().default(0),
		/** Ease factor in permille (2500 = 2.5x), as in SM-2. */
		easeFactor: integer('ease_factor').notNull().default(2500),
		stepIndex: integer('step_index').notNull().default(0),
		reps: integer('reps').notNull().default(0),
		lapses: integer('lapses').notNull().default(0),
		lastReviewedAt: timestamp('last_reviewed_at', { withTimezone: true }),
		...timestamps
	},
	(t) => [
		index('cards_deck_state_due_idx').on(t.deckId, t.state, t.dueAt),
		index('cards_deck_created_idx').on(t.deckId, t.createdAt),
		check('cards_ease_factor_min', sql`${t.easeFactor} >= 1300`),
		check('cards_interval_non_negative', sql`${t.intervalDays} >= 0`)
	]
);

export const reviewLogs = pgTable(
	'review_logs',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		cardId: uuid('card_id')
			.notNull()
			.references(() => cards.id, { onDelete: 'cascade' }),
		deckId: uuid('deck_id')
			.notNull()
			.references(() => decks.id, { onDelete: 'cascade' }),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		rating: smallint('rating').notNull(),
		stateBefore: cardState('state_before').notNull(),
		stateAfter: cardState('state_after').notNull(),
		intervalBefore: integer('interval_before').notNull(),
		intervalAfter: integer('interval_after').notNull(),
		easeBefore: integer('ease_before').notNull(),
		easeAfter: integer('ease_after').notNull(),
		durationMs: integer('duration_ms'),
		reviewedAt: timestamp('reviewed_at', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [
		index('review_logs_user_reviewed_idx').on(t.userId, t.reviewedAt),
		index('review_logs_deck_reviewed_idx').on(t.deckId, t.reviewedAt),
		index('review_logs_card_idx').on(t.cardId),
		check('review_logs_rating_range', sql`${t.rating} between 1 and 4`),
		check(
			'review_logs_duration_range',
			sql`${t.durationMs} is null or ${t.durationMs} between 0 and 3600000`
		)
	]
);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Deck = typeof decks.$inferSelect;
export type Card = typeof cards.$inferSelect;
export type ReviewLog = typeof reviewLogs.$inferSelect;
export type CardState = (typeof CARD_STATES)[number];
