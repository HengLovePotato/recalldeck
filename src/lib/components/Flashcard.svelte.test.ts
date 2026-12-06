import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Flashcard from './Flashcard.svelte';

const props = {
	front: 'la biblioteca',
	back: 'the library',
	state: 'review',
	tags: ['places', 'a2']
};

describe('Flashcard', () => {
	it('shows only the front until revealed', async () => {
		const screen = await render(Flashcard, { ...props, revealed: false });
		await expect.element(screen.getByText('la biblioteca')).toBeVisible();
		expect(screen.container.querySelector('[data-side=back]')).toBeNull();
	});

	it('shows the back once revealed', async () => {
		const screen = await render(Flashcard, { ...props, revealed: true });
		await expect.element(screen.getByText('the library')).toBeVisible();
	});

	it('renders the state badge and tags', async () => {
		const screen = await render(Flashcard, { ...props, revealed: false });
		await expect.element(screen.getByText('Review')).toBeVisible();
		await expect
			.element(screen.getByRole('list', { name: 'Tags' }))
			.toHaveTextContent('#places#a2');
	});

	it('keeps line breaks in multi-line answers', async () => {
		const screen = await render(Flashcard, {
			...props,
			back: 'line one\nline two',
			revealed: true
		});
		const back = screen.container.querySelector<HTMLElement>('[data-side=back]');
		expect(back?.textContent).toContain('line one\nline two');
		expect(back?.classList.contains('whitespace-pre-line')).toBe(true);
	});
});
