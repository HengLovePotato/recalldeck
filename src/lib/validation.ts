/**
 * Input schemas shared by the REST API, SvelteKit form actions and the browser.
 * Keep them free of server-only imports so client components can use them too.
 */
import { z } from 'zod';

export const DECK_COLORS = ['indigo', 'teal', 'amber', 'rose', 'violet', 'slate'] as const;
export const CARD_STATE_VALUES = ['new', 'learning', 'review', 'relearning'] as const;

const trimmed = (min: number, max: number, label: string) =>
	z
		.string({ error: `${label} is required` })
		.trim()
		.min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
		.max(max, `${label} must be at most ${max} characters`);

export const emailSchema = z
	.string({ error: 'Email is required' })
	.trim()
	.toLowerCase()
	.pipe(z.email('Enter a valid email address').max(254));

export const passwordSchema = z
	.string({ error: 'Password is required' })
	.min(10, 'Password must be at least 10 characters')
	.max(200, 'Password must be at most 200 characters');

export const timezoneSchema = z
	.string()
	.trim()
	.min(1)
	.max(64)
	.refine(
		(tz) => {
			try {
				new Intl.DateTimeFormat('en-US', { timeZone: tz });
				return true;
			} catch {
				return false;
			}
		},
		{ message: 'Unknown time zone' }
	);

export const signupSchema = z.object({
	email: emailSchema,
	password: passwordSchema,
	displayName: trimmed(1, 60, 'Name'),
	timezone: timezoneSchema.optional().default('UTC')
});

export const loginSchema = z.object({
	email: emailSchema,
	password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(200)
});

export const updateProfileSchema = z
	.object({
		displayName: trimmed(1, 60, 'Name'),
		timezone: timezoneSchema,
		dailyGoal: z.coerce
			.number()
			.int()
			.min(1, 'Goal must be at least 1')
			.max(1000, 'Goal must be at most 1000')
	})
	.partial();

export const changePasswordSchema = z.object({
	currentPassword: z.string().min(1, 'Current password is required'),
	newPassword: passwordSchema
});

const limit = (max: number, label: string) =>
	z.coerce
		.number({ error: `${label} must be a number` })
		.int(`${label} must be a whole number`)
		.min(0, `${label} cannot be negative`)
		.max(max, `${label} must be at most ${max}`);

export const deckInputSchema = z.object({
	name: trimmed(1, 80, 'Deck name'),
	description: z
		.string()
		.trim()
		.max(500, 'Description must be at most 500 characters')
		.optional()
		.default(''),
	color: z.enum(DECK_COLORS).optional().default('indigo'),
	newPerDay: limit(500, 'New cards per day').optional().default(20),
	reviewsPerDay: limit(5000, 'Reviews per day').optional().default(200)
});

export const deckUpdateSchema = z.object({
	name: trimmed(1, 80, 'Deck name').optional(),
	description: z.string().trim().max(500, 'Description must be at most 500 characters').optional(),
	color: z.enum(DECK_COLORS).optional(),
	newPerDay: limit(500, 'New cards per day').optional(),
	reviewsPerDay: limit(5000, 'Reviews per day').optional()
});

export const tagsSchema = z
	.array(
		z
			.string()
			.trim()
			.toLowerCase()
			.transform((t) => t.replace(/^#/, ''))
			.pipe(z.string().min(1).max(40, 'Tags must be at most 40 characters'))
	)
	.max(20, 'At most 20 tags')
	.transform((tags) => [...new Set(tags)]);

export const cardInputSchema = z.object({
	front: trimmed(1, 4000, 'Front'),
	back: trimmed(1, 4000, 'Back'),
	tags: tagsSchema.optional().default([])
});

export const cardUpdateSchema = z.object({
	front: trimmed(1, 4000, 'Front').optional(),
	back: trimmed(1, 4000, 'Back').optional(),
	tags: tagsSchema.optional(),
	suspended: z.boolean().optional()
});

export const cardListQuerySchema = z.object({
	q: z.string().trim().max(200).optional(),
	state: z.enum([...CARD_STATE_VALUES, 'suspended', 'due']).optional(),
	tag: z.string().trim().toLowerCase().max(40).optional(),
	limit: z.coerce.number().int().min(1).max(200).optional().default(50),
	offset: z.coerce.number().int().min(0).optional().default(0)
});

export const reviewInputSchema = z.object({
	rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)], {
		error: 'Rating must be 1 (Again), 2 (Hard), 3 (Good) or 4 (Easy)'
	}),
	durationMs: z.number().int().min(0).max(3_600_000).optional()
});

export const importSchema = z.object({
	csv: z.string().min(1, 'CSV text is required').max(2_000_000, 'CSV must be at most 2 MB')
});

export const statsQuerySchema = z.object({
	days: z.coerce.number().int().min(7).max(365).optional().default(30),
	deckId: z.uuid().optional()
});

/** Split a free-text tags field ("verbs, a2 #travel") into a tag array. */
export function splitTags(input: string): string[] {
	return input
		.split(/[\s,;]+/)
		.map((t) => t.trim())
		.filter(Boolean);
}

/** Flatten zod issues into `{ path, message }` pairs (first message per field wins in forms). */
export function flattenIssues(error: z.ZodError): { path: string; message: string }[] {
	return error.issues.map((i) => ({ path: i.path.join('.') || '_', message: i.message }));
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
	const out: Record<string, string> = {};
	for (const issue of flattenIssues(error)) out[issue.path] ??= issue.message;
	return out;
}

export type SignupInput = z.infer<typeof signupSchema>;
export type DeckInput = z.infer<typeof deckInputSchema>;
export type DeckUpdate = z.infer<typeof deckUpdateSchema>;
export type CardInput = z.infer<typeof cardInputSchema>;
export type CardUpdate = z.infer<typeof cardUpdateSchema>;
export type CardListQuery = z.infer<typeof cardListQuerySchema>;
