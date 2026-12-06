import { greeting } from '#lib/format.ts';
import { requireUser } from '#lib/server/forms.ts';
import { listDecks } from '#lib/server/services/deck.service.ts';
import { getStats } from '#lib/server/services/stats.service.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = requireUser(locals);
	const now = new Date();
	const [decks, stats] = await Promise.all([
		listDecks(user.id, now),
		getStats(user.id, { days: 7 }, now)
	]);
	const hour = Number(
		new Intl.DateTimeFormat('en-US', {
			hour: 'numeric',
			hourCycle: 'h23',
			timeZone: user.timezone
		}).format(now)
	);
	const dateLabel = now.toLocaleDateString('en-GB', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		timeZone: user.timezone
	});

	const due = decks.reduce(
		(acc, d) => ({
			new: acc.new + d.counts.dueToday.new,
			learning: acc.learning + d.counts.dueToday.learning,
			review: acc.review + d.counts.dueToday.review
		}),
		{ new: 0, learning: 0, review: 0 }
	);

	return {
		greeting: `${greeting(hour)}, ${user.displayName.split(' ')[0]}`,
		dateLabel,
		due,
		decks: decks.map((d) => ({
			id: d.id,
			name: d.name,
			color: d.color,
			total: d.counts.total,
			dueToday: d.counts.dueToday
		})),
		stats: {
			streak: stats.streak,
			today: stats.today,
			forecast: stats.forecast,
			retention: stats.retention,
			week: stats.days
		}
	};
};
