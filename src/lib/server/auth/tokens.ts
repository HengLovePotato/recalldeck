import { createHash, randomBytes } from 'node:crypto';

export const SESSION_COOKIE = 'rd_session';

/** 256-bit random bearer token, URL-safe. */
export function generateSessionToken(): string {
	return randomBytes(32).toString('base64url');
}

/** Sessions are stored by the SHA-256 of their token so a database leak can't be replayed. */
export function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

/** Extract a bearer token from an Authorization header. */
export function bearerToken(header: string | null | undefined): string | null {
	if (!header) return null;
	const match = /^Bearer\s+([A-Za-z0-9_-]{20,})$/i.exec(header.trim());
	return match ? match[1] : null;
}
