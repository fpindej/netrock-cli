import { expect, test, type Page } from '@playwright/test';
import { routes } from './fixtures.ts';

test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

/** Interactive elements smaller than 44x44; inline text links are exempt. */
async function smallTargets(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const selector =
			'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
		const small: string[] = [];
		for (const element of document.querySelectorAll<HTMLElement>(selector)) {
			if (element.closest('[hidden], dialog:not([open]), details:not([open]) > :not(summary)')) {
				continue;
			}
			// Checkboxes and radios are hit through their wrapping label
			const label = element instanceof HTMLInputElement ? element.closest('label') : null;
			const target = label ?? element;
			const box = target.getBoundingClientRect();
			// Skip links and other visually hidden controls are measured when focused
			if (box.width <= 2 && box.height <= 2) continue;
			const style = getComputedStyle(element);
			if (style.visibility === 'hidden' || element.closest('.sr-only:not(:focus)')) continue;
			// Inline links inside running text are exempt (WCAG 2.5.8)
			if (element.tagName === 'A' && style.display === 'inline') {
				if (element.closest('p, li, dd, figcaption, td')) continue;
			}
			// Scroll regions are not targets
			if (element.getAttribute('role') === 'region' || element.tagName === 'PRE') continue;
			if (element.getAttribute('role') === 'tabpanel') continue;
			if (box.height < 43.5 || box.width < 43.5) {
				const name = (element.getAttribute('aria-label') ?? element.textContent ?? '')
					.trim()
					.replace(/\s+/g, ' ')
					.slice(0, 40);
				small.push(
					`${element.tagName.toLowerCase()} "${name}" ${Math.round(box.width)}x${Math.round(box.height)}`
				);
			}
		}
		return small;
	});
}

for (const route of routes.filter((r) => r.html)) {
	test(`${route.name}: every target is at least 44px on a coarse pointer`, async ({ page }) => {
		await page.goto(route.path);
		expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
		// Open the disclosures whose contents are targets too
		await page.evaluate(() => {
			for (const details of document.querySelectorAll('details')) details.open = true;
		});
		expect(await smallTargets(page)).toEqual([]);
	});
}

test('generator panels: expanded details, options and files dialog', async ({ page }) => {
	await page.goto('/?preset=full&frontend=1');
	await page.evaluate(() => {
		for (const details of document.querySelectorAll('details')) details.open = true;
	});
	const details = page.getByRole('button', { name: 'Details', exact: true });
	while ((await details.count()) > 0) await details.first().click();
	expect(await smallTargets(page)).toEqual([]);

	await page.getByRole('button', { name: 'Preview files' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole('button', { name: /^src, / })).toBeVisible({ timeout: 15000 });
	expect(await smallTargets(page)).toEqual([]);
});

test('list rows are 48px: menu links and FAQ questions', async ({ page }) => {
	await page.goto('/faq');
	await page.locator('header summary').click();
	const heights = await page.evaluate(() =>
		[...document.querySelectorAll<HTMLElement>('header details a, main details > summary')].map(
			(element) => element.getBoundingClientRect().height
		)
	);
	expect(heights.length).toBeGreaterThan(10);
	expect(Math.min(...heights)).toBeGreaterThanOrEqual(47.5);
});

test('skip link is 44px tall when focused', async ({ page }) => {
	await page.goto('/');
	await page.keyboard.press('Tab');
	const box = await page.getByRole('link', { name: 'Skip to generator' }).boundingBox();
	expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});
