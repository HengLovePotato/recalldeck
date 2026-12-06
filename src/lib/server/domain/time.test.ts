import { describe, expect, it } from 'vitest';
import {
	addDaysToKey,
	dayKey,
	diffDays,
	endOfToday,
	isValidTimeZone,
	startOfDay,
	todayBounds,
	tzOffsetMinutes
} from './time';

describe('time helpers', () => {
	it('computes the local calendar date in a time zone', () => {
		const instant = new Date('2026-12-06T20:30:00Z');
		expect(dayKey(instant, 'UTC')).toBe('2026-12-06');
		expect(dayKey(instant, 'Asia/Kuala_Lumpur')).toBe('2026-12-07');
		expect(dayKey(instant, 'America/Los_Angeles')).toBe('2026-12-06');
	});

	it('reads UTC offsets including half-hour zones', () => {
		const d = new Date('2026-12-07T00:00:00Z');
		expect(tzOffsetMinutes(d, 'Asia/Kuala_Lumpur')).toBe(480);
		expect(tzOffsetMinutes(d, 'Asia/Kolkata')).toBe(330);
		expect(tzOffsetMinutes(d, 'America/New_York')).toBe(-300);
		expect(tzOffsetMinutes(d, 'UTC')).toBe(0);
	});

	it('finds the UTC start of a local day', () => {
		expect(startOfDay('2026-12-07', 'Asia/Kuala_Lumpur').toISOString()).toBe(
			'2026-12-06T16:00:00.000Z'
		);
		expect(startOfDay('2026-12-07', 'America/New_York').toISOString()).toBe(
			'2026-12-07T05:00:00.000Z'
		);
	});

	it('handles DST transitions', () => {
		// US clocks spring forward on 2026-03-08; midnight is still EST (UTC-5).
		expect(startOfDay('2026-03-08', 'America/New_York').toISOString()).toBe(
			'2026-03-08T05:00:00.000Z'
		);
		// The next midnight is EDT (UTC-4): the day is only 23 hours long.
		expect(startOfDay('2026-03-09', 'America/New_York').toISOString()).toBe(
			'2026-03-09T04:00:00.000Z'
		);
	});

	it('does calendar arithmetic on day keys across month and year ends', () => {
		expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDaysToKey('2028-03-01', -1)).toBe('2028-02-29');
		expect(diffDays('2026-12-01', '2026-12-07')).toBe(6);
		expect(diffDays('2026-12-07', '2026-12-01')).toBe(-6);
	});

	it('returns today bounds and end of day', () => {
		const now = new Date('2026-12-07T03:00:00Z');
		const b = todayBounds(now, 'Asia/Kuala_Lumpur');
		expect(b.key).toBe('2026-12-07');
		expect(b.start.toISOString()).toBe('2026-12-06T16:00:00.000Z');
		expect(b.end.toISOString()).toBe('2026-12-07T16:00:00.000Z');
		expect(endOfToday(now, 'Asia/Kuala_Lumpur')).toEqual(b.end);
	});

	it('validates IANA time zone names', () => {
		expect(isValidTimeZone('Europe/Berlin')).toBe(true);
		expect(isValidTimeZone('Mars/Olympus_Mons')).toBe(false);
		expect(isValidTimeZone('')).toBe(false);
	});
});
