import { describe, expect, it } from 'vitest';
import {
	formatInterval,
	fuzzInterval,
	previewIntervals,
	schedule,
	type Rating,
	type Schedule
} from './scheduler';

const NOW = new Date('2026-12-07T09:00:00Z');
const MIN = 60_000;
const DAY = 86_400_000;
const noFuzz = { random: () => 0.5 };

function card(overrides: Partial<Schedule> = {}): Schedule {
	return {
		state: 'new',
		dueAt: NOW,
		intervalDays: 0,
		easeFactor: 2500,
		stepIndex: 0,
		reps: 0,
		lapses: 0,
		...overrides
	};
}

const minutesUntil = (s: Schedule) => (s.dueAt.getTime() - NOW.getTime()) / MIN;
const daysUntil = (s: Schedule) => (s.dueAt.getTime() - NOW.getTime()) / DAY;

describe('schedule — new and learning cards', () => {
	it('moves a new card answered Good to the second learning step', () => {
		const next = schedule(card(), 3, NOW, noFuzz);
		expect(next.state).toBe('learning');
		expect(next.stepIndex).toBe(1);
		expect(minutesUntil(next)).toBe(10);
		expect(next.reps).toBe(1);
	});

	it('restarts learning on Again', () => {
		const next = schedule(card({ state: 'learning', stepIndex: 1 }), 1, NOW, noFuzz);
		expect(next.state).toBe('learning');
		expect(next.stepIndex).toBe(0);
		expect(minutesUntil(next)).toBe(1);
	});

	it('uses the midpoint of the first two steps for Hard on the first step', () => {
		const next = schedule(card(), 2, NOW, noFuzz);
		expect(minutesUntil(next)).toBe(5.5);
		expect(next.stepIndex).toBe(0);
	});

	it('graduates after the last learning step with the graduating interval', () => {
		const next = schedule(card({ state: 'learning', stepIndex: 1 }), 3, NOW, noFuzz);
		expect(next.state).toBe('review');
		expect(next.intervalDays).toBe(1);
		expect(daysUntil(next)).toBe(1);
		expect(next.stepIndex).toBe(0);
	});

	it('graduates immediately with the easy interval on Easy', () => {
		const next = schedule(card(), 4, NOW, noFuzz);
		expect(next.state).toBe('review');
		expect(next.intervalDays).toBe(4);
	});

	it('resets the ease of a new card to the starting ease', () => {
		const next = schedule(card({ easeFactor: 1700 }), 3, NOW, noFuzz);
		expect(next.easeFactor).toBe(2500);
	});
});

describe('schedule — review cards', () => {
	const reviewCard = card({ state: 'review', intervalDays: 10, easeFactor: 2500, reps: 5 });

	it('multiplies the interval by the ease factor on Good', () => {
		const next = schedule(reviewCard, 3, NOW, noFuzz);
		expect(next.state).toBe('review');
		expect(next.intervalDays).toBe(25);
		expect(next.easeFactor).toBe(2500);
	});

	it('grows slowly and lowers ease on Hard', () => {
		const next = schedule(reviewCard, 2, NOW, noFuzz);
		expect(next.intervalDays).toBe(12);
		expect(next.easeFactor).toBe(2350);
	});

	it('applies the easy bonus and raises ease on Easy', () => {
		const next = schedule(reviewCard, 4, NOW, noFuzz);
		expect(next.intervalDays).toBe(33);
		expect(next.easeFactor).toBe(2650);
	});

	it('keeps the order hard < good < easy even for tiny intervals', () => {
		const tiny = card({ state: 'review', intervalDays: 1, easeFactor: 1300 });
		const [h, g, e] = ([2, 3, 4] as Rating[]).map((r) => schedule(tiny, r, NOW, noFuzz));
		expect(h.intervalDays).toBeLessThan(g.intervalDays);
		expect(g.intervalDays).toBeLessThan(e.intervalDays);
	});

	it('gives credit for overdue days on Good', () => {
		const late = { ...reviewCard, dueAt: new Date(NOW.getTime() - 4 * DAY) };
		expect(schedule(late, 3, NOW, noFuzz).intervalDays).toBe(30);
	});

	it('sends a forgotten card to relearning and counts a lapse', () => {
		const next = schedule(reviewCard, 1, NOW, noFuzz);
		expect(next.state).toBe('relearning');
		expect(next.lapses).toBe(1);
		expect(next.intervalDays).toBe(5);
		expect(next.easeFactor).toBe(2300);
		expect(minutesUntil(next)).toBe(10);
	});

	it('never lets ease drop below the minimum', () => {
		const next = schedule({ ...reviewCard, easeFactor: 1350 }, 1, NOW, noFuzz);
		expect(next.easeFactor).toBe(1300);
	});

	it('caps the interval at the maximum', () => {
		const next = schedule({ ...reviewCard, intervalDays: 30000 }, 4, NOW, noFuzz);
		expect(next.intervalDays).toBe(36500);
	});
});

describe('schedule — relearning cards', () => {
	const lapsed = card({ state: 'relearning', intervalDays: 5, easeFactor: 2300, lapses: 1 });

	it('returns to review with the shrunken interval on Good', () => {
		const next = schedule(lapsed, 3, NOW, noFuzz);
		expect(next.state).toBe('review');
		expect(next.intervalDays).toBe(5);
		expect(next.lapses).toBe(1);
	});

	it('adds a day on Easy', () => {
		expect(schedule(lapsed, 4, NOW, noFuzz).intervalDays).toBe(6);
	});

	it('stays in relearning on Again', () => {
		const next = schedule(lapsed, 1, NOW, noFuzz);
		expect(next.state).toBe('relearning');
		expect(minutesUntil(next)).toBe(10);
	});
});

describe('fuzz and helpers', () => {
	it('does not fuzz short intervals', () => {
		expect(fuzzInterval(2, () => 0)).toBe(2);
	});

	it('fuzzes longer intervals within ±5% (min 1 day)', () => {
		expect(fuzzInterval(100, () => 0)).toBe(95);
		expect(fuzzInterval(100, () => 0.999999)).toBe(105);
		expect(fuzzInterval(10, () => 0)).toBe(9);
	});

	it('rejects invalid ratings', () => {
		expect(() => schedule(card(), 5 as Rating, NOW)).toThrow(RangeError);
	});

	it('previews the four outcomes of a new card', () => {
		const preview = previewIntervals(card(), NOW);
		expect(Object.values(preview).map(formatInterval)).toEqual(['1m', '6m', '10m', '4d']);
	});

	it('formats intervals compactly', () => {
		expect(formatInterval(30_000)).toBe('1m');
		expect(formatInterval(3 * 3_600_000)).toBe('3h');
		expect(formatInterval(45 * DAY)).toBe('1.5mo');
		expect(formatInterval(365 * DAY)).toBe('1y');
	});
});
