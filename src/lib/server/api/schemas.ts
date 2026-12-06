/**
 * Response (DTO) schemas for the REST API. Request schemas live in src/lib/validation.ts and
 * are shared with the SvelteKit form actions. Both feed the generated OpenAPI document.
 */
import { z } from '@hono/zod-openapi';
import { CARD_STATE_VALUES, DECK_COLORS } from '../../validation';

const isoDate = z.string().openapi({ format: 'date-time', example: '2026-12-07T09:00:00.000Z' });
const uuid = z
	.string()
	.openapi({ format: 'uuid', example: '6f1c2a9e-4b7d-4c1e-9a55-0d8b1f3c2e11' });

export const ErrorSchema = z
	.object({
		error: z.object({
			code: z.enum([
				'validation_error',
				'unauthorized',
				'forbidden',
				'not_found',
				'conflict',
				'rate_limited',
				'internal_error'
			]),
			message: z.string(),
			details: z.array(z.object({ path: z.string(), message: z.string() })).optional()
		})
	})
	.openapi('Error');

export const UserSchema = z
	.object({
		id: uuid,
		email: z.string().openapi({ format: 'email', example: 'demo@recalldeck.app' }),
		displayName: z.string().openapi({ example: 'Aisha Rahman' }),
		timezone: z.string().openapi({ example: 'Asia/Kuala_Lumpur' }),
		dailyGoal: z.number().int().openapi({ example: 60 }),
		createdAt: isoDate
	})
	.openapi('User');

export const SessionSchema = z
	.object({
		user: UserSchema,
		token: z.string().openapi({ description: 'Bearer token. Also set as the rd_session cookie.' }),
		expiresAt: isoDate
	})
	.openapi('Session');

const DueTodaySchema = z.object({
	new: z.number().int(),
	learning: z.number().int(),
	review: z.number().int()
});

export const DeckSchema = z
	.object({
		id: uuid,
		name: z.string().openapi({ example: 'Spanish A2 vocabulary' }),
		description: z.string(),
		color: z.enum(DECK_COLORS),
		newPerDay: z.number().int(),
		reviewsPerDay: z.number().int(),
		createdAt: isoDate,
		updatedAt: isoDate
	})
	.openapi('Deck');

export const DeckWithCountsSchema = DeckSchema.extend({
	counts: z.object({
		total: z.number().int(),
		new: z.number().int(),
		learning: z.number().int(),
		review: z.number().int(),
		suspended: z.number().int(),
		dueToday: DueTodaySchema
	})
}).openapi('DeckWithCounts');

export const CardSchema = z
	.object({
		id: uuid,
		deckId: uuid,
		front: z.string().openapi({ example: 'la biblioteca' }),
		back: z.string().openapi({ example: 'the library' }),
		tags: z.array(z.string()).openapi({ example: ['places', 'a2'] }),
		state: z.enum(CARD_STATE_VALUES),
		suspended: z.boolean(),
		dueAt: isoDate,
		intervalDays: z.number().int(),
		easeFactor: z.number().int().openapi({ description: 'Permille: 2500 = 2.5×' }),
		reps: z.number().int(),
		lapses: z.number().int(),
		lastReviewedAt: isoDate.nullable(),
		createdAt: isoDate,
		updatedAt: isoDate
	})
	.openapi('Card');

export const CardPageSchema = z
	.object({
		items: z.array(CardSchema),
		total: z.number().int(),
		limit: z.number().int(),
		offset: z.number().int()
	})
	.openapi('CardPage');

export const ReviewLogSchema = z
	.object({
		id: uuid,
		cardId: uuid,
		rating: z.number().int().min(1).max(4),
		stateBefore: z.enum(CARD_STATE_VALUES),
		stateAfter: z.enum(CARD_STATE_VALUES),
		intervalBefore: z.number().int(),
		intervalAfter: z.number().int(),
		easeBefore: z.number().int(),
		easeAfter: z.number().int(),
		durationMs: z.number().int().nullable(),
		reviewedAt: isoDate
	})
	.openapi('ReviewLog');

export const StudyStateSchema = z
	.object({
		deck: z.object({
			id: uuid,
			name: z.string(),
			color: z.string(),
			newPerDay: z.number().int(),
			reviewsPerDay: z.number().int()
		}),
		counts: DueTodaySchema,
		card: z
			.object({
				id: uuid,
				front: z.string(),
				back: z.string(),
				tags: z.array(z.string()),
				state: z.enum(CARD_STATE_VALUES),
				intervals: z
					.object({ '1': z.string(), '2': z.string(), '3': z.string(), '4': z.string() })
					.openapi({
						description: 'Next interval label per rating',
						example: { '1': '1m', '2': '6m', '3': '10m', '4': '4d' }
					})
			})
			.nullable(),
		nextLearningDueAt: isoDate.nullable(),
		reviewedToday: z.number().int()
	})
	.openapi('StudyState');

export const ReviewResultSchema = z
	.object({ card: CardSchema, log: ReviewLogSchema, study: StudyStateSchema })
	.openapi('ReviewResult');

export const ImportResultSchema = z
	.object({
		imported: z.number().int(),
		duplicates: z.number().int(),
		errors: z.array(z.object({ line: z.number().int(), message: z.string() }))
	})
	.openapi('ImportResult');

export const StatsSchema = z
	.object({
		timezone: z.string(),
		today: z.object({
			date: z.string(),
			reviews: z.number().int(),
			goal: z.number().int(),
			minutes: z.number().int()
		}),
		streak: z.object({
			current: z.number().int(),
			longest: z.number().int(),
			studiedToday: z.boolean(),
			atRisk: z.boolean()
		}),
		days: z.array(
			z.object({
				date: z.string(),
				reviews: z.number().int(),
				correct: z.number().int(),
				minutes: z.number().int()
			})
		),
		retention: z.object({
			answered: z.number().int(),
			passed: z.number().int(),
			rate: z.number().nullable()
		}),
		forecast: z.array(z.object({ date: z.string(), due: z.number().int() })),
		cards: z.object({
			new: z.number().int(),
			learning: z.number().int(),
			young: z.number().int(),
			mature: z.number().int(),
			suspended: z.number().int(),
			total: z.number().int()
		}),
		totals: z.object({ reviews: z.number().int(), minutes: z.number().int() })
	})
	.openapi('Stats');

export const HealthSchema = z
	.object({
		status: z.enum(['ok', 'degraded']),
		database: z.enum(['up', 'down']),
		version: z.string()
	})
	.openapi('Health');

export const IdParam = <N extends string>(name: N) =>
	z.object({
		[name]: z.string().openapi({ param: { name, in: 'path' }, format: 'uuid' })
	} as Record<N, z.ZodString>);
