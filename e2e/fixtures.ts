import { test as base, expect, type Page } from '@playwright/test';

/** A page that fails the test if the browser logs an error or warning, or a request 5xx's. */
export const test = base.extend<{ page: Page; allowedConsole: RegExp[] }>({
	/** Console messages a test expects (e.g. the browser's log line for a deliberate 404). */
	allowedConsole: [[], { option: true }],
	page: async ({ page, allowedConsole }, use) => {
		const problems: string[] = [];
		page.on('console', (msg) => {
			if (msg.type() !== 'error' && msg.type() !== 'warning') return;
			if (allowedConsole.some((re) => re.test(msg.text()))) return;
			problems.push(`${msg.type()}: ${msg.text()}`);
		});
		page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
		page.on('response', (res) => {
			if (res.status() >= 500) problems.push(`HTTP ${res.status()} ${res.url()}`);
		});
		await use(page);
		expect(problems, 'browser console errors / server errors').toEqual([]);
	}
});

export { expect };

/** Wait until SvelteKit has hydrated so client-side handlers are attached. */
export async function hydrated(page: Page) {
	await page.waitForLoadState('networkidle');
}

export async function signInAsDemo(page: Page) {
	await page.goto('/login');
	await hydrated(page);
	await page.getByLabel('Email').fill('demo@recalldeck.app');
	await page.getByLabel('Password').fill('recalldeck-demo');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await page.waitForURL('**/dashboard');
}
