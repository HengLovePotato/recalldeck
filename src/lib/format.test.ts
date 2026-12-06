import { describe, expect, it } from 'vitest';
import {
	dayMonth,
	deckColorClass,
	greeting,
	percent,
	pluralize,
	relativeDue,
	shortDay
} from './format';

const NOW = new Date('2026-12-07T09:00:00Z');
const at = (ms: number) => new Date(NOW.getTime() + ms);

describe('relativeDue', () => {
	it('describes near, future and past times', () => {
		expect(relativeDue(at(20_000), NOW)).toBe('now');
		expect(relativeDue(at(5 * 60_000), NOW)).toBe('in 5 min');
		expect(relativeDue(at(3 * 3_600_000), NOW)).toBe('in 3 h');
		expect(relativeDue(at(86_400_000), NOW)).toBe('tomorrow');
		expect(relativeDue(at(-86_400_000), NOW)).toBe('yesterday');
		expect(relativeDue(at(12 * 86_400_000), NOW)).toBe('in 12 days');
		expect(relativeDue(at(-2 * 86_400_000).toISOString(), NOW)).toBe('2 days ago');
	});
});

describe('formatting helpers', () => {
	it('pluralizes with thousands separators', () => {
		expect(pluralize(1, 'card')).toBe('1 card');
		expect(pluralize(1200, 'card')).toBe('1,200 cards');
		expect(pluralize(2, 'day')).toBe('2 days');
	});

	it('formats percentages and missing values', () => {
		expect(percent(0.873)).toBe('87%');
		expect(percent(0.873, 1)).toBe('87.3%');
		expect(percent(null)).toBe('—');
	});

	it('labels day keys without shifting time zones', () => {
		expect(shortDay('2026-12-07')).toBe('Mon 7');
		expect(dayMonth('2026-12-07')).toBe('7 Dec');
	});

	it('greets by hour and falls back to the default deck colour', () => {
		expect(greeting(8)).toBe('Good morning');
		expect(greeting(20)).toBe('Good evening');
		expect(deckColorClass('teal')).toBe('bg-deck-teal');
		expect(deckColorClass('neon')).toBe('bg-deck-indigo');
	});
});
