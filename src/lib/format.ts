/** Display helpers shared by pages and components (browser-safe, no server imports). */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "now", "in 5 min", "in 3 h", "tomorrow", "in 12 days", "2 days ago". */
export function relativeDue(due: Date | string, now: Date = new Date()): string {
	const diff = new Date(due).getTime() - now.getTime();
	const abs = Math.abs(diff);
	if (abs < MINUTE) return 'now';
	const past = diff < 0;
	let text: string;
	if (abs < HOUR) text = `${Math.round(abs / MINUTE)} min`;
	else if (abs < DAY) text = `${Math.round(abs / HOUR)} h`;
	else {
		const days = Math.round(abs / DAY);
		if (days === 1) return past ? 'yesterday' : 'tomorrow';
		text = `${days} days`;
	}
	return past ? `${text} ago` : `in ${text}`;
}

export function pluralize(n: number, singular: string, plural = `${singular}s`): string {
	return `${n.toLocaleString('en')} ${n === 1 ? singular : plural}`;
}

export function percent(rate: number | null | undefined, digits = 0): string {
	if (rate === null || rate === undefined || Number.isNaN(rate)) return '—';
	return `${(rate * 100).toFixed(digits)}%`;
}

/** "Mon 7" style label for a YYYY-MM-DD key (no time-zone shift). */
export function shortDay(key: string): string {
	const [y, m, d] = key.split('-').map(Number);
	const date = new Date(Date.UTC(y, m - 1, d));
	return `${date.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' })} ${d}`;
}

/** "7 Dec" label for a YYYY-MM-DD key. */
export function dayMonth(key: string): string {
	const [y, m, d] = key.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC'
	});
}

export function greeting(hour: number): string {
	if (hour < 5) return 'Up late';
	if (hour < 12) return 'Good morning';
	if (hour < 18) return 'Good afternoon';
	return 'Good evening';
}

export const STATE_LABELS: Record<string, string> = {
	new: 'New',
	learning: 'Learning',
	review: 'Review',
	relearning: 'Relearning'
};

export const DECK_COLOR_CLASSES: Record<string, string> = {
	indigo: 'bg-deck-indigo',
	teal: 'bg-deck-teal',
	amber: 'bg-deck-amber',
	rose: 'bg-deck-rose',
	violet: 'bg-deck-violet',
	slate: 'bg-deck-slate'
};

export function deckColorClass(color: string): string {
	return DECK_COLOR_CLASSES[color] ?? DECK_COLOR_CLASSES.indigo;
}
