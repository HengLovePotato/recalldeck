import { describe, expect, it } from 'vitest';
import { computeStreaks } from './streak';

const TODAY = '2026-12-07';

describe('computeStreaks', () => {
	it('returns zeros when there is no history', () => {
		expect(computeStreaks([], TODAY)).toEqual({
			current: 0,
			longest: 0,
			studiedToday: false,
			atRisk: false
		});
	});

	it('counts consecutive days ending today', () => {
		const s = computeStreaks(['2026-12-05', '2026-12-06', '2026-12-07'], TODAY);
		expect(s).toMatchObject({ current: 3, longest: 3, studiedToday: true, atRisk: false });
	});

	it('keeps the streak alive (but at risk) if today is not studied yet', () => {
		const s = computeStreaks(['2026-12-04', '2026-12-05', '2026-12-06'], TODAY);
		expect(s).toMatchObject({ current: 3, studiedToday: false, atRisk: true });
	});

	it('breaks the streak after a missed day', () => {
		const s = computeStreaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05'], TODAY);
		expect(s.current).toBe(0);
		expect(s.longest).toBe(3);
	});

	it('ignores duplicates, order and future days', () => {
		const s = computeStreaks(['2026-12-07', '2026-12-06', '2026-12-07', '2026-12-09'], TODAY);
		expect(s).toMatchObject({ current: 2, longest: 2 });
	});

	it('handles month boundaries', () => {
		const s = computeStreaks(['2026-11-29', '2026-11-30', '2026-12-01'], '2026-12-01');
		expect(s.current).toBe(3);
	});
});
