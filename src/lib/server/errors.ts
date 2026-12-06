/** Domain errors thrown by services and mapped to HTTP responses by the API and page handlers. */
export type ErrorCode =
	| 'validation_error'
	| 'unauthorized'
	| 'forbidden'
	| 'not_found'
	| 'conflict'
	| 'rate_limited'
	| 'internal_error';

export interface FieldIssue {
	path: string;
	message: string;
}

export class AppError extends Error {
	constructor(
		readonly status: number,
		readonly code: ErrorCode,
		message: string,
		readonly details?: FieldIssue[]
	) {
		super(message);
		this.name = new.target.name;
	}

	toJSON() {
		return {
			error: {
				code: this.code,
				message: this.message,
				...(this.details ? { details: this.details } : {})
			}
		};
	}
}

export class ValidationError extends AppError {
	constructor(message: string, details?: FieldIssue[]) {
		super(400, 'validation_error', message, details);
	}
}

export class UnauthorizedError extends AppError {
	constructor(message = 'Authentication required') {
		super(401, 'unauthorized', message);
	}
}

export class ForbiddenError extends AppError {
	constructor(message = 'You do not have access to this resource') {
		super(403, 'forbidden', message);
	}
}

export class NotFoundError extends AppError {
	constructor(resource: string) {
		super(404, 'not_found', `${resource} not found`);
	}
}

export class ConflictError extends AppError {
	constructor(message: string) {
		super(409, 'conflict', message);
	}
}

export class RateLimitError extends AppError {
	constructor(readonly retryAfterSeconds: number) {
		super(429, 'rate_limited', 'Too many attempts. Please wait and try again.');
	}
}

/** Postgres unique_violation. */
export function isUniqueViolation(err: unknown): boolean {
	const e = err as { code?: string; cause?: { code?: string } } | null;
	return e?.code === '23505' || e?.cause?.code === '23505';
}
