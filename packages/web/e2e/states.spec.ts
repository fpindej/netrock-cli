import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';

/** Interactive states, each scanned with axe and, with SHOTS_DIR set, captured. */

const shotsDir = process.env.SHOTS_DIR;
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function scanAndCapture(page: Page, name: string) {
	if (shotsDir) await page.screenshot({ path: join(shotsDir, `state-${name}.png`) });
	const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
	expect(
		violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
	).toEqual([]);
}

async function hydrated(page: Page) {
	await expect(page.locator('#download')).not.toHaveAttribute('aria-disabled', 'true');
}

test.describe('desktop', () => {
	test.use({ viewport: { width: 1280, height: 720 } });

	test.beforeEach(async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
	});

	test('files tab with a file open', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		await page.getByRole('tab', { name: /^Files/ }).click();
		await page.getByRole('button', { name: 'README.md', exact: true }).click();
		await expect(page.getByLabel('Contents of README.md')).toBeInViewport();
		await scanAndCapture(page, 'files-tab');
	});

	test('advanced settings with ports and superuser', async ({ page }) => {
		await page.goto('/?port=14000');
		await hydrated(page);
		await page.locator('#advanced summary').click();
		await page.locator('#advanced').scrollIntoViewIfNeeded();
		await expect(page.getByRole('table', { name: 'Local ports' })).toBeVisible();
		await scanAndCapture(page, 'advanced');
	});

	test('cascade confirm', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		await page.locator('label[for="feature-auth"]').click();
		await expect(page.getByRole('button', { name: /^Keep Authentication$/ })).toBeVisible();
		await page.locator('#feature-auth').scrollIntoViewIfNeeded();
		await scanAndCapture(page, 'cascade');
	});

	test('oauth providers under Full', async ({ page }) => {
		await page.goto('/?preset=full&frontend=1');
		await hydrated(page);
		const providers = page.getByRole('group', { name: /^Providers/ });
		await providers.scrollIntoViewIfNeeded();
		await expect(providers).toBeVisible();
		await scanAndCapture(page, 'oauth');
	});

	test('next steps after download', async ({ page }) => {
		await page.goto('/?name=acme-shop');
		await hydrated(page);
		await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
		await expect(page.getByRole('heading', { name: 'Next steps for acme-shop' })).toBeFocused();
		await scanAndCapture(page, 'next-steps');
	});

	test('changelog with a targeted release', async ({ page }) => {
		await page.goto('/changelog#v0-9-5');
		await scanAndCapture(page, 'changelog-target');
	});
});

test.describe('phone', () => {
	test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

	test.beforeEach(async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
	});

	test('open menu', async ({ page }) => {
		await page.goto('/faq');
		await page.locator('header summary').click();
		await expect(page.getByRole('link', { name: 'Changelog' }).first()).toBeVisible();
		await scanAndCapture(page, 'menu');
	});

	test('files dialog with a file open', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		await page.getByRole('button', { name: 'Preview files' }).click();
		const dialog = page.getByRole('dialog', { name: 'Files' });
		await dialog.getByRole('button', { name: 'README.md', exact: true }).click();
		await expect(dialog.getByLabel('Contents of README.md')).toBeVisible();
		await scanAndCapture(page, 'files-dialog');
	});

	test('commands and the receipt use the 13px code size without ligatures', async ({ page }) => {
		await page.goto('/');
		const styles = await page.locator('#run pre').evaluateAll((elements) =>
			elements.map((element) => {
				const style = getComputedStyle(element);
				return `${style.fontSize} ${style.fontVariantLigatures}`;
			})
		);
		expect(styles.length).toBeGreaterThan(3);
		expect(new Set(styles)).toEqual(new Set(['13px none']));
	});

	test('bottom bar', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		await page.locator('#feature-claude').scrollIntoViewIfNeeded();
		await expect(page.getByRole('button', { name: 'Download my-app.zip' }).last()).toBeVisible();
		await scanAndCapture(page, 'bottom-bar');
	});
});
