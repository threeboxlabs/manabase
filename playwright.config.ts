import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
	testDir: './e2e',
	testMatch: '*.e2e.ts',
	use: { baseURL: 'http://127.0.0.1:4331' },
	projects: [{ name: 'iphone-webkit', use: { ...devices['iPhone 13'], browserName: 'webkit' } }],
	webServer: { command: 'pnpm preview --port 4331 --strictPort --host 127.0.0.1', url: 'http://127.0.0.1:4331', reuseExistingServer: !process.env.CI }
});
