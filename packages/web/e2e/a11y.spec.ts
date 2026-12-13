import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { routes } from './fixtures.ts';

const widths = [320, 768, 1280];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

for (const width of widths) {
	test.describe(`axe at ${width}px`, () => {
		test.use({ viewport: { width, height: 900 } });

		for (const route of routes.filter((r) => r.html)) {
			test(`${route.name} has no violations`, async ({ page }) => {
				await page.emulateMedia({ reducedMotion: 'reduce' });
				await page.goto(route.path);
				await page.waitForLoadState('networkidle');
				const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
				const summary = violations.map(
					(v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
				);
				expect(summary).toEqual([]);
			});
		}
	});
}
