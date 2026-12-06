import { expect, signInAsDemo, test } from './fixtures';

test('studying works on a phone-sized screen without horizontal scrolling', async ({ page }) => {
	await signInAsDemo(page);
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - window.innerWidth
	);
	expect(overflow).toBeLessThanOrEqual(0);

	await page.getByRole('link', { name: 'Study', exact: true }).first().click();
	await page.waitForURL(/\/study\//);
	await page.getByRole('button', { name: 'Show answer' }).click();
	await expect(page.getByRole('group', { name: /how well/i })).toBeVisible();
	await page.getByRole('button', { name: /Good/ }).click();
	await expect(
		page.getByRole('button', { name: 'Show answer' }).or(page.getByText(/All done|Nearly there/))
	).toBeVisible();
});
