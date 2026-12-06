import { and, eq, gt, lt, ne } from 'drizzle-orm';
import { config } from '../config';
import { getDb, type Executor } from '../db';
import { sessions, users, type User } from '../db/schema';
import { getDummyHash, hashPassword, verifyPassword } from '../auth/password';
import { RateLimiter } from '../auth/rate-limit';
import { generateSessionToken, hashToken } from '../auth/tokens';
import { ConflictError, UnauthorizedError, ValidationError, isUniqueViolation } from '../errors';
import {
	changePasswordSchema,
	loginSchema,
	signupSchema,
	updateProfileSchema
} from '../../validation';
import { parseOrThrow } from './validate';

const DAY_MS = 86_400_000;

/** Public view of a user — never includes the password hash. */
export interface PublicUser {
	id: string;
	email: string;
	displayName: string;
	timezone: string;
	dailyGoal: number;
	createdAt: Date;
}

export interface SessionResult {
	user: PublicUser;
	token: string;
	expiresAt: Date;
}

export const authLimiter = new RateLimiter(() => config().AUTH_RATE_LIMIT, 15 * 60_000);

export function toPublicUser(u: User): PublicUser {
	return {
		id: u.id,
		email: u.email,
		displayName: u.displayName,
		timezone: u.timezone,
		dailyGoal: u.dailyGoal,
		createdAt: u.createdAt
	};
}

async function createSession(db: Executor, userId: string, userAgent?: string | null) {
	const token = generateSessionToken();
	const expiresAt = new Date(Date.now() + config().SESSION_TTL_DAYS * DAY_MS);
	await db.insert(sessions).values({
		id: hashToken(token),
		userId,
		expiresAt,
		userAgent: userAgent?.slice(0, 200) ?? null
	});
	return { token, expiresAt };
}

export async function signup(
	input: unknown,
	meta: { ip?: string; userAgent?: string | null } = {}
): Promise<SessionResult> {
	const data = parseOrThrow(signupSchema, input);
	authLimiter.consume(`signup:${meta.ip ?? 'unknown'}`);
	const db = getDb();
	try {
		const passwordHash = await hashPassword(data.password);
		return await db.transaction(async (tx) => {
			const [user] = await tx
				.insert(users)
				.values({
					email: data.email,
					displayName: data.displayName,
					passwordHash,
					timezone: data.timezone
				})
				.returning();
			const session = await createSession(tx, user.id, meta.userAgent);
			return { user: toPublicUser(user), ...session };
		});
	} catch (err) {
		if (isUniqueViolation(err))
			throw new ConflictError('An account with this email already exists');
		throw err;
	}
}

export async function login(
	input: unknown,
	meta: { ip?: string; userAgent?: string | null } = {}
): Promise<SessionResult> {
	const data = parseOrThrow(loginSchema, input);
	authLimiter.consume(`login:${meta.ip ?? 'unknown'}:${data.email}`);
	const db = getDb();
	const user = await db.query.users.findFirst({ where: eq(users.email, data.email) });
	// Always run a hash comparison so response time doesn't reveal whether the email exists.
	const ok = await verifyPassword(data.password, user?.passwordHash ?? (await getDummyHash()));
	if (!user || !ok) throw new UnauthorizedError('Incorrect email or password');
	const session = await createSession(db, user.id, meta.userAgent);
	return { user: toPublicUser(user), ...session };
}

/**
 * Resolve a raw session token to its user. Sessions slide: when less than half the TTL
 * remains, the expiry is pushed forward. Returns null for unknown or expired tokens.
 */
export async function validateSession(
	token: string | null | undefined
): Promise<{ user: PublicUser; expiresAt: Date; renewed: boolean } | null> {
	if (!token) return null;
	const db = getDb();
	const id = hashToken(token);
	const rows = await db
		.select({ session: sessions, user: users })
		.from(sessions)
		.innerJoin(users, eq(users.id, sessions.userId))
		.where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())))
		.limit(1);
	const row = rows[0];
	if (!row) return null;

	const ttl = config().SESSION_TTL_DAYS * DAY_MS;
	let expiresAt = row.session.expiresAt;
	let renewed = false;
	if (expiresAt.getTime() - Date.now() < ttl / 2) {
		expiresAt = new Date(Date.now() + ttl);
		renewed = true;
		await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
	}
	return { user: toPublicUser(row.user), expiresAt, renewed };
}

export async function logout(token: string | null | undefined): Promise<void> {
	if (!token) return;
	await getDb()
		.delete(sessions)
		.where(eq(sessions.id, hashToken(token)));
}

export async function getUser(userId: string): Promise<PublicUser> {
	const user = await getDb().query.users.findFirst({ where: eq(users.id, userId) });
	if (!user) throw new UnauthorizedError();
	return toPublicUser(user);
}

export async function updateProfile(userId: string, input: unknown): Promise<PublicUser> {
	const data = parseOrThrow(updateProfileSchema, input);
	if (Object.keys(data).length === 0) return getUser(userId);
	const [user] = await getDb().update(users).set(data).where(eq(users.id, userId)).returning();
	if (!user) throw new UnauthorizedError();
	return toPublicUser(user);
}

/** Change the password and sign out every other session. */
export async function changePassword(
	userId: string,
	input: unknown,
	currentToken?: string | null
): Promise<void> {
	const data = parseOrThrow(changePasswordSchema, input);
	const db = getDb();
	const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
	if (!user) throw new UnauthorizedError();
	if (!(await verifyPassword(data.currentPassword, user.passwordHash))) {
		throw new ValidationError('Current password is incorrect', [
			{ path: 'currentPassword', message: 'Current password is incorrect' }
		]);
	}
	if (data.currentPassword === data.newPassword) {
		const issue = { path: 'newPassword', message: 'New password must differ from the current one' };
		throw new ValidationError(issue.message, [issue]);
	}
	const passwordHash = await hashPassword(data.newPassword);
	await db.transaction(async (tx) => {
		await tx.update(users).set({ passwordHash }).where(eq(users.id, userId));
		const keep = currentToken ? hashToken(currentToken) : '';
		await tx.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.id, keep)));
	});
}

/** Housekeeping: remove expired sessions. Returns the number deleted. */
export async function purgeExpiredSessions(now = new Date()): Promise<number> {
	const deleted = await getDb()
		.delete(sessions)
		.where(lt(sessions.expiresAt, now))
		.returning({ id: sessions.id });
	return deleted.length;
}
