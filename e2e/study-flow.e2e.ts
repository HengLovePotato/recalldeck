import { expect, hydrated, signInAsDemo, test } from './fixtures';

test('a new learner signs up, builds a deck and studies it', async ({ page }) => {
	const email = `e2e-${Date.now()}@example.com`;

	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Remember what you learn');
	await page.getByRole('link', { name: 'Create a free account' }).click();
	await hydrated(page);

	await page.getByLabel('Your name').fill('Playwright Tester');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill('a long test password');
	await page.getByRole('button', { name: 'Create account' }).click();
	await page.waitForURL('**/decks?welcome=1');
	await expect(page.getByRole('status')).toContainText('Welcome to RecallDeck');

	// Create a deck
	await hydrated(page);
	await page.getByLabel('Name').fill('Capitals');
	await page.getByLabel('New cards per day').fill('10');
	await page.getByRole('button', { name: 'Create deck' }).click();
	await page.waitForURL(/\/decks\/[0-9a-f-]+\?created=1$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Capitals');
	await hydrated(page);

	// Add one card by hand
	await page.getByLabel('Front').fill('Capital of Malaysia');
	await page.getByLabel('Back').fill('Kuala Lumpur');
	await page.getByLabel('Tags (space separated)').fill('asia');
	await page.getByRole('button', { name: 'Add card' }).click();
	await expect(page.getByText('✓ Added')).toBeVisible();

	// Import two more from CSV
	await page.getByText('Import from CSV').click();
	await page
		.getByLabel('…or paste CSV')
		.fill('front,back,tags\nCapital of Japan,Tokyo,asia\nCapital of Peru,Lima,americas\n');
	await page.getByRole('button', { name: 'Import' }).click();
	await expect(page.getByRole('status').filter({ hasText: 'imported' })).toContainText(
		'2 cards imported'
	);

	await page.reload();
	await expect(page.getByText('3 matches')).toBeVisible();
	await page.getByLabel('Filter by tag').selectOption('asia');
	await page.getByRole('button', { name: 'Filter' }).click();
	await expect(page.getByText('2 matches')).toBeVisible();

	// Study: reveal with Space, answer with the keyboard and buttons
	await page.getByRole('link', { name: 'Study now' }).click();
	await page.waitForURL(/\/study\//);
	await hydrated(page);
	await expect(page.getByLabel('3 new, 0 learning, 0 to review')).toBeVisible();
	await expect(page.getByText('Capital of Malaysia')).toBeVisible();

	await page.keyboard.press('Space');
	await expect(page.getByText('Kuala Lumpur')).toBeVisible();
	await expect(page.getByRole('button', { name: /Easy/ })).toContainText('4d');
	await page.keyboard.press('4'); // Easy: graduates straight to review

	await expect(page.getByText('Capital of Japan')).toBeVisible();
	await page.getByRole('button', { name: 'Show answer' }).click();
	await page.getByRole('button', { name: /Good/ }).click(); // into learning (10 min)

	await expect(page.getByText('Capital of Peru')).toBeVisible();
	await page.keyboard.press('Space');
	await page.keyboard.press('4');

	// Only the learning card remains, due in 10 minutes → shown early (learn-ahead).
	await expect(page.getByText('Capital of Japan')).toBeVisible();
	await page.keyboard.press('Space');
	await page.keyboard.press('3');

	await expect(page.getByRole('heading', { name: 'All done for today' })).toBeVisible();
	await expect(page.getByText(/You answered 4 cards this session/)).toBeVisible();

	// Stats reflect the session
	await page.getByRole('link', { name: 'See stats' }).click();
	await page.waitForURL('**/stats');
	await expect(page.getByTestId('streak-current')).toHaveText('1');
	await expect(page.getByText('Done for today — nice.')).toBeVisible();

	// Sign out
	await page.getByRole('button', { name: 'Sign out' }).first().click();
	await page.waitForURL('**/login?signedOut=1');
	await page.goto('/dashboard');
	await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
});

test('the demo account shows a populated dashboard, deck and card history', async ({ page }) => {
	await signInAsDemo(page);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Aisha');
	await expect(page.getByTestId('streak-current')).not.toHaveText('0');
	await expect(page.getByRole('link', { name: 'Spanish A2 — everyday vocabulary' })).toBeVisible();

	await page.getByRole('link', { name: 'Decks', exact: true }).click();
	await page.getByRole('link', { name: 'Spanish A2 — everyday vocabulary' }).click();
	await expect(page.getByText(/40 cards|41 cards/).first()).toBeVisible();

	await page.getByRole('link', { name: 'Next →' }).click();
	await expect(page).toHaveURL(/page=2/);
	await expect(page.getByText('Page 2 of 2')).toBeVisible();

	await page.getByRole('link', { name: 'la biblioteca' }).click();
	await expect(page.getByRole('heading', { name: 'Review history' })).toBeVisible();
	await expect(page.locator('table tbody tr').first()).toBeVisible();
});

test.describe('not found', () => {
	test.use({ allowedConsole: [/status of 404/] });

	test('unknown decks return a friendly 404 page', async ({ page }) => {
		await signInAsDemo(page);
		const res = await page.goto('/decks/00000000-0000-4000-8000-000000000000');
		expect(res?.status()).toBe(404);
		await expect(page.getByRole('heading', { name: 'We couldn’t find that page' })).toBeVisible();
	});
});
