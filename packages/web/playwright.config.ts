import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 15500);

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: `http://127.0.0.1:${port}`,
		...devices['Desktop Chrome'],
		acceptDownloads: true
	},
	webServer: {
		command: `pnpm exec tsx scripts/serve-build.ts ${port}`,
		url: `http://127.0.0.1:${port}/`,
		reuseExistingServer: !process.env.CI
	}
});
