import { RateLimitError } from '../errors';

/**
 * Fixed-window, in-memory rate limiter for sign-in and sign-up.
 * Good enough for a single instance; swap for Redis or a proxy rule when scaling out
 * (see docs/ARCHITECTURE.md → Known limitations).
 */
export class RateLimiter {
	private hits = new Map<string, { count: number; resetAt: number }>();

	constructor(
		private readonly limit: () => number,
		private readonly windowMs: number
	) {}

	/** Record an attempt and throw RateLimitError when the window's limit is exceeded. */
	consume(key: string, now = Date.now()): void {
		const entry = this.hits.get(key);
		if (!entry || entry.resetAt <= now) {
			this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
			this.prune(now);
			return;
		}
		entry.count++;
		if (entry.count > this.limit()) {
			throw new RateLimitError(Math.ceil((entry.resetAt - now) / 1000));
		}
	}

	reset(key?: string): void {
		if (key) this.hits.delete(key);
		else this.hits.clear();
	}

	private prune(now: number): void {
		if (this.hits.size < 10_000) return;
		for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k);
	}
}
