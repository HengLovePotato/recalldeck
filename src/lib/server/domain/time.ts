/**
 * Calendar helpers that work in a user's IANA time zone without a date library.
 * A "day key" is the local calendar date as YYYY-MM-DD.
 */

const DAY_MS = 86_400_000;

export function isValidTimeZone(tz: string): boolean {
	if (!tz) return false;
	try {
		new Intl.DateTimeFormat('en-US', { timeZone: tz });
		return true;
	} catch {
		return false;
	}
}

const keyFormatters = new Map<string, Intl.DateTimeFormat>();

/** Local calendar date of `date` in `tz`, e.g. "2026-12-07". */
export function dayKey(date: Date, tz: string): string {
	let fmt = keyFormatters.get(tz);
	if (!fmt) {
		fmt = new Intl.DateTimeFormat('en-CA', {
			timeZone: tz,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		});
		keyFormatters.set(tz, fmt);
	}
	return fmt.format(date);
}

/** Offset of `tz` from UTC at `date`, in minutes (e.g. +480 for Asia/Kuala_Lumpur). */
export function tzOffsetMinutes(date: Date, tz: string): number {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: tz,
		timeZoneName: 'longOffset'
	}).formatToParts(date);
	const name = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
	const match = /GMT([+-])(\d{2}):?(\d{2})?/.exec(name);
	if (!match) return 0;
	const sign = match[1] === '-' ? -1 : 1;
	return sign * (Number(match[2]) * 60 + Number(match[3] ?? 0));
}

/** UTC instant at which the local date `key` begins in `tz`. */
export function startOfDay(key: string, tz: string): Date {
	const [y, m, d] = key.split('-').map(Number);
	const utcMidnight = Date.UTC(y, m - 1, d);
	// Two passes handle DST transitions where the offset at the guess differs.
	let guess = utcMidnight - tzOffsetMinutes(new Date(utcMidnight), tz) * 60_000;
	guess = utcMidnight - tzOffsetMinutes(new Date(guess), tz) * 60_000;
	return new Date(guess);
}

/** Add `days` to a day key using pure calendar arithmetic. */
export function addDaysToKey(key: string, days: number): string {
	const [y, m, d] = key.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from key `a` to key `b` (b - a). */
export function diffDays(a: string, b: string): number {
	const [ay, am, ad] = a.split('-').map(Number);
	const [by, bm, bd] = b.split('-').map(Number);
	return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / DAY_MS);
}

/** The instant the user's current local day ends (= start of tomorrow). */
export function endOfToday(now: Date, tz: string): Date {
	return startOfDay(addDaysToKey(dayKey(now, tz), 1), tz);
}

/** Bounds of the user's local day containing `now`. */
export function todayBounds(now: Date, tz: string): { start: Date; end: Date; key: string } {
	const key = dayKey(now, tz);
	return { key, start: startOfDay(key, tz), end: startOfDay(addDaysToKey(key, 1), tz) };
}
