import type { z } from 'zod';
import { ValidationError } from '../errors';
import { flattenIssues } from '../../validation';

/** Parse `input` with `schema`, converting zod failures into a ValidationError with field details. */
export function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
	const result = schema.safeParse(input);
	if (!result.success) {
		const details = flattenIssues(result.error);
		throw new ValidationError(details[0]?.message ?? 'Invalid input', details);
	}
	return result.data;
}
