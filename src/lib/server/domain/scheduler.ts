/**
 * SM-2 style spaced-repetition scheduler with learning steps (the model popularised by Anki).
 *
 * A card moves through four states:
 *
 *   new ──► learning ──► review ◄──► relearning
 *
 * - `new` cards have never been answered.
 * - `learning` cards walk through short LEARNING_STEPS (minutes) before graduating.
 * - `review` cards are scheduled in whole days; the interval grows by the ease factor.
 * - `relearning` cards were forgotten ("Again" on a review card) and walk RELEARNING_STEPS
 *   before returning to `review` with a shrunken interval.
 *
 * Everything here is pure: callers pass `now` and an optional random source, which keeps the
 * algorithm deterministic in tests.
 */

export type CardState = 'new' | 'learning' | 'review' | 'relearning';
export type Rating = 1 | 2 | 3 | 4;

export const RATINGS = [1, 2, 3, 4] as const satisfies readonly Rating[];
export const RATING_LABELS: Record<Rating, string> = {
	1: 'Again',
	2: 'Hard',
	3: 'Good',
	4: 'Easy'
};

export interface Schedule {
	state: CardState;
	dueAt: Date;
	intervalDays: number;
	/** Permille, 2500 = 2.5×. */
	easeFactor: number;
	stepIndex: number;
	reps: number;
	lapses: number;
}

export interface SchedulerOptions {
	learningStepsMinutes: readonly number[];
	relearningStepsMinutes: readonly number[];
	graduatingIntervalDays: number;
	easyIntervalDays: number;
	startingEase: number;
	minimumEase: number;
	easyBonus: number;
	hardMultiplier: number;
	lapseMultiplier: number;
	maximumIntervalDays: number;
	/** Returns a number in [0, 1). Used to spread out review intervals ("fuzz"). */
	random: () => number;
}

export const DEFAULT_OPTIONS: SchedulerOptions = {
	learningStepsMinutes: [1, 10],
	relearningStepsMinutes: [10],
	graduatingIntervalDays: 1,
	easyIntervalDays: 4,
	startingEase: 2500,
	minimumEase: 1300,
	easyBonus: 1.3,
	hardMultiplier: 1.2,
	lapseMultiplier: 0.5,
	maximumIntervalDays: 36500,
	random: Math.random
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export function isRating(value: unknown): value is Rating {
	return value === 1 || value === 2 || value === 3 || value === 4;
}

function addMinutes(now: Date, minutes: number): Date {
	return new Date(now.getTime() + minutes * MINUTE);
}

function addDays(now: Date, days: number): Date {
	return new Date(now.getTime() + days * DAY);
}

/**
 * Spread intervals of 3+ days by up to ±5% (at least ±1 day) so cards added together
 * don't stay clumped together forever. `random() === 0.5` means no fuzz.
 */
export function fuzzInterval(days: number, random: () => number): number {
	if (days < 3) return days;
	const spread = Math.max(1, Math.round(days * 0.05));
	const offset = Math.round((random() * 2 - 1) * spread);
	return Math.max(1, days + offset);
}

function clampInterval(days: number, opts: SchedulerOptions): number {
	return Math.min(opts.maximumIntervalDays, Math.max(1, Math.round(days)));
}

function graduate(
	card: Schedule,
	intervalDays: number,
	now: Date,
	opts: SchedulerOptions,
	extra: Partial<Schedule> = {}
): Schedule {
	const interval = clampInterval(intervalDays, opts);
	return {
		...card,
		state: 'review',
		stepIndex: 0,
		intervalDays: interval,
		dueAt: addDays(now, interval),
		reps: card.reps + 1,
		...extra
	};
}

function answerStep(
	card: Schedule,
	rating: Rating,
	now: Date,
	steps: readonly number[],
	stepState: 'learning' | 'relearning',
	graduation: { good: number; easy: number },
	opts: SchedulerOptions
): Schedule {
	const index = Math.min(card.stepIndex, steps.length - 1);
	const base = { ...card, state: stepState, reps: card.reps + 1 } satisfies Schedule;

	switch (rating) {
		case 1:
			return { ...base, stepIndex: 0, dueAt: addMinutes(now, steps[0]) };
		case 2: {
			// Repeat the current step; on the first of several steps, use the midpoint of the first two.
			const delay =
				index === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[index] * 1.5;
			return { ...base, stepIndex: index, dueAt: addMinutes(now, delay) };
		}
		case 3:
			if (index + 1 < steps.length) {
				return { ...base, stepIndex: index + 1, dueAt: addMinutes(now, steps[index + 1]) };
			}
			return graduate(card, graduation.good, now, opts);
		case 4:
			return graduate(card, graduation.easy, now, opts);
	}
}

function answerReview(card: Schedule, rating: Rating, now: Date, opts: SchedulerOptions): Schedule {
	const ease = card.easeFactor / 1000;
	const elapsedDays = Math.max(0, card.intervalDays);
	// Days the card was overdue (negative when answered early is clamped to 0).
	const dueDiffDays = (now.getTime() - card.dueAt.getTime()) / DAY;
	const daysLate = Math.max(0, dueDiffDays);

	if (rating === 1) {
		const shrunk = clampInterval(elapsedDays * opts.lapseMultiplier, opts);
		return {
			...card,
			state: 'relearning',
			stepIndex: 0,
			lapses: card.lapses + 1,
			reps: card.reps + 1,
			easeFactor: Math.max(opts.minimumEase, card.easeFactor - 200),
			intervalDays: shrunk,
			dueAt: addMinutes(now, opts.relearningStepsMinutes[0])
		};
	}

	const hardInterval = Math.max(elapsedDays + 1, elapsedDays * opts.hardMultiplier);
	const goodInterval = Math.max(hardInterval + 1, (elapsedDays + daysLate / 2) * ease);
	const easyInterval = Math.max(goodInterval + 1, (elapsedDays + daysLate) * ease * opts.easyBonus);

	let interval: number;
	let easeFactor = card.easeFactor;
	if (rating === 2) {
		interval = hardInterval;
		easeFactor = Math.max(opts.minimumEase, card.easeFactor - 150);
	} else if (rating === 3) {
		interval = goodInterval;
	} else {
		interval = easyInterval;
		easeFactor = card.easeFactor + 150;
	}

	const days = clampInterval(fuzzInterval(clampInterval(interval, opts), opts.random), opts);
	return {
		...card,
		state: 'review',
		stepIndex: 0,
		reps: card.reps + 1,
		easeFactor,
		intervalDays: days,
		dueAt: addDays(now, days)
	};
}

/** Apply one answer to a card and return its next schedule. */
export function schedule(
	card: Schedule,
	rating: Rating,
	now: Date,
	options: Partial<SchedulerOptions> = {}
): Schedule {
	if (!isRating(rating)) throw new RangeError(`Invalid rating: ${String(rating)}`);
	const opts = { ...DEFAULT_OPTIONS, ...options };

	switch (card.state) {
		case 'new':
		case 'learning':
			return answerStep(
				{ ...card, easeFactor: card.state === 'new' ? opts.startingEase : card.easeFactor },
				rating,
				now,
				opts.learningStepsMinutes,
				'learning',
				{ good: opts.graduatingIntervalDays, easy: opts.easyIntervalDays },
				opts
			);
		case 'relearning':
			return answerStep(
				card,
				rating,
				now,
				opts.relearningStepsMinutes,
				'relearning',
				{ good: card.intervalDays, easy: card.intervalDays + 1 },
				opts
			);
		case 'review':
			return answerReview(card, rating, now, opts);
	}
}

/** Milliseconds until the card would be due again for each possible answer (no fuzz). */
export function previewIntervals(card: Schedule, now: Date): Record<Rating, number> {
	const noFuzz = { random: () => 0.5 };
	return {
		1: schedule(card, 1, now, noFuzz).dueAt.getTime() - now.getTime(),
		2: schedule(card, 2, now, noFuzz).dueAt.getTime() - now.getTime(),
		3: schedule(card, 3, now, noFuzz).dueAt.getTime() - now.getTime(),
		4: schedule(card, 4, now, noFuzz).dueAt.getTime() - now.getTime()
	};
}

/** Compact human label for an interval: "1m", "10m", "3h", "4d", "2.1mo", "1.5y". */
export function formatInterval(ms: number): string {
	const minutes = ms / MINUTE;
	if (minutes < 60) return `${Math.max(1, Math.round(minutes))}m`;
	const hours = minutes / 60;
	if (hours < 24) return `${Math.round(hours)}h`;
	const days = hours / 24;
	if (days < 30) return `${Math.round(days)}d`;
	if (days < 365) return `${(days / 30).toFixed(1).replace(/\.0$/, '')}mo`;
	return `${(days / 365).toFixed(1).replace(/\.0$/, '')}y`;
}
