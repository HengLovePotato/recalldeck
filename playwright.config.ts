import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const chromePath = process.env.CHROME_PATH;

/**
 * End-to-end tests run against the production build (`node build`) and a real database.
 * Run `npm run db:migrate && npm run db:seed` first so the demo account exists.
 */
export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	fullyParallel: false,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: `http://localhost:${PORT}`,
		trace: 'retain-on-failure',
		launchOptions: chromePath ? { executablePath: chromePath } : {}
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: '**/mobile.e2e.ts' },
		{ name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: '**/mobile.e2e.ts' }
	],
	webServer: {
		command: 'npm run build && node build',
		port: PORT,
		reuseExistingServer: !process.env.CI,
		timeout: 180_000,
		env: {
			PORT: String(PORT),
			ORIGIN: `http://localhost:${PORT}`,
			NODE_ENV: 'production',
			COOKIE_SECURE: 'false',
			BODY_SIZE_LIMIT: '3M',
			DATABASE_URL:
				process.env.DATABASE_URL ?? 'postgres://recalldeck:recalldeck@localhost:5432/recalldeck'
		}
	}
});
