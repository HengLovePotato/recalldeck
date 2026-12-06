import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

/**
 * Password hashing with Node's built-in scrypt (memory-hard, no native add-on needed).
 * Format: scrypt$N$r$p$<salt b64url>$<hash b64url>
 */
const KEY_LENGTH = 64;
const DEFAULTS = { N: 16384, r: 8, p: 1 };

function derive(password: string, salt: Buffer, opts: ScryptOptions): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		scrypt(
			password.normalize('NFKC'),
			salt,
			KEY_LENGTH,
			{ ...opts, maxmem: 64 * 1024 * 1024 },
			(err, key) => (err ? reject(err) : resolve(key))
		);
	});
}

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const key = await derive(password, salt, DEFAULTS);
	return [
		'scrypt',
		DEFAULTS.N,
		DEFAULTS.r,
		DEFAULTS.p,
		salt.toString('base64url'),
		key.toString('base64url')
	].join('$');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
	const parts = stored.split('$');
	if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
	const [, n, r, p, saltB64, hashB64] = parts;
	const expected = Buffer.from(hashB64, 'base64url');
	const actual = await derive(password, Buffer.from(saltB64, 'base64url'), {
		N: Number(n),
		r: Number(r),
		p: Number(p)
	});
	return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** A pre-computed hash used to keep login timing similar when the email doesn't exist. */
let dummyHash: Promise<string> | undefined;
export function getDummyHash(): Promise<string> {
	dummyHash ??= hashPassword('not-a-real-password-just-for-timing');
	return dummyHash;
}
