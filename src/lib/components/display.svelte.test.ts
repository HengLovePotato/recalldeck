import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import BarChart from './BarChart.svelte';
import DueCounts from './DueCounts.svelte';
import ProgressBar from './ProgressBar.svelte';
import StateBadge from './StateBadge.svelte';
import StreakBadge from './StreakBadge.svelte';

describe('DueCounts', () => {
	it('summarises new, learning and review counts', async () => {
		const screen = await render(DueCounts, { counts: { new: 4, learning: 1, review: 12 } });
		await expect
			.element(screen.getByLabelText('4 new, 1 learning, 12 to review'))
			.toHaveTextContent('4 new1 learning12 to review');
	});

	it('says nothing is due when all counts are zero', async () => {
		const screen = await render(DueCounts, { counts: { new: 0, learning: 0, review: 0 } });
		await expect.element(screen.getByText('Nothing due')).toBeVisible();
	});
});

describe('StateBadge', () => {
	it('labels card states and prefers "Suspended"', async () => {
		const a = await render(StateBadge, { state: 'relearning' });
		await expect.element(a.getByText('Relearning')).toBeVisible();
		const b = await render(StateBadge, { state: 'review', suspended: true });
		await expect.element(b.getByText('Suspended')).toBeVisible();
	});
});

describe('StreakBadge', () => {
	it('nudges when the streak is at risk', async () => {
		const screen = await render(StreakBadge, {
			current: 6,
			longest: 9,
			studiedToday: false,
			atRisk: true
		});
		await expect.element(screen.getByTestId('streak-current')).toHaveTextContent('6');
		await expect.element(screen.getByText(/keep it going/)).toBeVisible();
		await expect.element(screen.getByText(/Longest: 9 days/)).toBeVisible();
	});

	it('invites the learner to start a streak', async () => {
		const screen = await render(StreakBadge, {
			current: 0,
			longest: 0,
			studiedToday: false,
			atRisk: false
		});
		await expect.element(screen.getByText(/start a streak/)).toBeVisible();
	});
});

describe('ProgressBar', () => {
	it('exposes progress to assistive tech and caps at the maximum', async () => {
		const screen = await render(ProgressBar, { value: 75, max: 60, label: 'Daily goal' });
		const bar = screen.getByRole('progressbar', { name: 'Daily goal' });
		await expect.element(bar).toHaveAttribute('aria-valuenow', '60');
		await expect.element(bar).toHaveAttribute('aria-valuemax', '60');
	});
});

describe('BarChart', () => {
	const data = [
		{ label: 'Mon', value: 3, part: 2 },
		{ label: 'Tue', value: 0, part: 0 },
		{ label: 'Wed', value: 8, part: 7 }
	];

	it('draws one group per datum and labels the chart', async () => {
		const screen = await render(BarChart, { data, title: 'Reviews per day' });
		await expect.element(screen.getByRole('img', { name: 'Reviews per day' })).toBeVisible();
		expect(screen.container.querySelectorAll('g[data-bar]')).toHaveLength(3);
	});

	it('includes an accessible data table', async () => {
		const screen = await render(BarChart, {
			data,
			title: 'Reviews per day',
			valueLabel: 'Reviews',
			partLabel: 'Remembered'
		});
		const rows = screen.container.querySelectorAll('table tbody tr');
		expect(rows).toHaveLength(3);
		expect(rows[2].textContent).toBe('Wed87');
	});
});
