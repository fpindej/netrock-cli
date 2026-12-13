import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { routes, viewports } from './fixtures.ts';

const shotsDir = process.env.SHOTS_DIR;

/** Scrolls through the page so scroll reveals run, then back to the top. */
async function scrollThrough(page: Page) {
	await page.evaluate(async () => {
		const step = Math.max(200, Math.floor(innerHeight * 0.8));
		for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
			scrollTo(0, y);
			await new Promise((resolve) => setTimeout(resolve, 60));
		}
		scrollTo(0, 0);
	});
	await page.waitForTimeout(400);
}

for (const viewport of viewports) {
	test.describe(`${viewport.width}x${viewport.height}`, () => {
		test.use({ viewport });

		for (const route of routes) {
			test(`${route.name} has no horizontal overflow`, async ({ page }) => {
				const errors: string[] = [];
				page.on('pageerror', (error) => errors.push(error.message));
				page.on('console', (message) => {
					if (message.type() === 'error' && !message.text().includes('404')) {
						errors.push(message.text());
					}
				});

				await page.goto(route.path);
				if (route.html) await scrollThrough(page);

				const overflow = await page.evaluate(() => {
					const width = document.documentElement.clientWidth;
					const offenders: string[] = [];
					if (route_html()) {
						for (const element of document.body.querySelectorAll<HTMLElement>('*')) {
							if (element.closest('[role="region"], .sr-only, dialog:not([open])')) continue;
							const box = element.getBoundingClientRect();
							if (box.width === 0 || box.height === 0) continue;
							if (box.right > width + 1 || box.left < -1) {
								offenders.push(
									`${element.tagName.toLowerCase()}.${element.className.toString().slice(0, 60)} [${Math.round(box.left)}, ${Math.round(box.right)}]`
								);
							}
						}
					}
					return {
						scrollWidth: document.documentElement.scrollWidth,
						width,
						offenders: offenders.slice(0, 10)
					};

					function route_html() {
						return document.contentType === 'text/html';
					}
				});

				if (shotsDir) {
					await page.screenshot({
						path: join(shotsDir, `${route.name}-${viewport.width}x${viewport.height}.png`),
						fullPage: true
					});
				}

				// The browser's own XML viewer lays out the feed, not the site
				if (route.html) {
					expect(overflow.scrollWidth, JSON.stringify(overflow.offenders)).toBeLessThanOrEqual(
						overflow.width
					);
					expect(overflow.offenders).toEqual([]);
				}
				expect(errors).toEqual([]);
			});
		}
	});
}
