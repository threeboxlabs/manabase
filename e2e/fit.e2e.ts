import { test, expect } from '@playwright/test';
import { viewports, expectFits } from './fit';

// No screen may ever scroll sideways. Setup and event screens may scroll
// vertically; the life counter must fit the screen.
for (const vp of viewports) {
	test(`no screen scrolls sideways; the life counter fits: ${vp.name} ${vp.width}×${vp.height}`, async ({ page }) => {
		await page.setViewportSize({ width: vp.width, height: vp.height });
		const start = page.getByRole('button', { name: 'Start', exact: true });
		await page.goto('/');
		await expect(start).toBeVisible();
		await expectFits(page, 'setup', { scroll: true });
		await start.click();
		await expect(start).toBeHidden();
		await expectFits(page, 'life counter');
		await page.goto('/event');
		await expect(page.locator('.page')).toBeVisible();
		await expectFits(page, 'event', { scroll: true });
	});
}
