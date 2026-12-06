import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RatingButtons from './RatingButtons.svelte';

const intervals = { '1': '1m', '2': '6m', '3': '10m', '4': '4d' } as const;

describe('RatingButtons', () => {
	it('shows the four answers with their next intervals', async () => {
		const screen = await render(RatingButtons, { intervals, onrate: () => {} });
		for (const [label, interval] of [
			['Again', '1m'],
			['Hard', '6m'],
			['Good', '10m'],
			['Easy', '4d']
		]) {
			const button = screen.getByRole('button', { name: new RegExp(label) });
			await expect.element(button).toBeVisible();
			expect(button.element().textContent?.replace(/\s+/g, ' ').trim()).toMatch(
				`${label} ${interval}`
			);
		}
		await expect.element(screen.getByRole('group', { name: /how well/i })).toBeVisible();
	});

	it('reports the chosen rating', async () => {
		const onrate = vi.fn();
		const screen = await render(RatingButtons, { intervals, onrate });
		await screen.getByRole('button', { name: /Good/ }).click();
		await screen.getByRole('button', { name: /Again/ }).click();
		expect(onrate.mock.calls).toEqual([[3], [1]]);
	});

	it('disables every button while an answer is being saved', async () => {
		const screen = await render(RatingButtons, { intervals, onrate: () => {}, disabled: true });
		for (const name of ['Again', 'Hard', 'Good', 'Easy']) {
			await expect.element(screen.getByRole('button', { name: new RegExp(name) })).toBeDisabled();
		}
	});

	it('advertises the keyboard shortcut for each button', async () => {
		const screen = await render(RatingButtons, { intervals, onrate: () => {} });
		await expect
			.element(screen.getByRole('button', { name: /Easy/ }))
			.toHaveAttribute('aria-keyshortcuts', '4');
	});
});
