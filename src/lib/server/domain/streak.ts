import { addDaysToKey, diffDays } from './time';

export interface StreakSummary {
	/** Consecutive study days ending today — or yesterday, if today isn't studied yet. */
	current: number;
	longest: number;
	studiedToday: boolean;
	/** True when the streak is alive but needs a review today to continue. */
	atRisk: boolean;
}

/**
 * Compute study streaks from the set of local day keys (YYYY-MM-DD) with at least one review.
 * Input may be unsorted and contain duplicates; days after `today` are ignored.
 */
export function computeStreaks(studyDays: Iterable<string>, today: string): StreakSummary {
	const days = [...new Set(studyDays)].filter((d) => d <= today).sort();
	if (days.length === 0) return { current: 0, longest: 0, studiedToday: false, atRisk: false };

	let longest = 1;
	let run = 1;
	for (let i = 1; i < days.length; i++) {
		run = diffDays(days[i - 1], days[i]) === 1 ? run + 1 : 1;
		longest = Math.max(longest, run);
	}

	const set = new Set(days);
	const studiedToday = set.has(today);
	let cursor = studiedToday ? today : addDaysToKey(today, -1);
	let current = 0;
	while (set.has(cursor)) {
		current++;
		cursor = addDaysToKey(cursor, -1);
	}

	return { current, longest, studiedToday, atRisk: current > 0 && !studiedToday };
}
