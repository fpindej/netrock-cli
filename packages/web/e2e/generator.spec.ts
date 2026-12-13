import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import { referenceProject, zipModes } from './reference.ts';

/** The two generated secrets are random; everything else must match byte for byte. */
const SECRET = /(?<![A-Za-z0-9])[A-Za-z0-9]{64}(?![A-Za-z0-9])/g;

async function hydrated(page: Page) {
	await expect(page.locator('#download')).not.toHaveAttribute('aria-disabled', 'true');
}

test.describe('desktop', () => {
	test.use({ viewport: { width: 1280, height: 720 } });

	test('download is above the fold at 1280x720', async ({ page }) => {
		await page.goto('/');
		const box = await page.locator('#download').boundingBox();
		expect(box).not.toBeNull();
		const bottom = (box?.y ?? 0) + (box?.height ?? 0);
		test.info().annotations.push({ type: 'download-bottom', description: String(bottom) });
		// Spec: below 720. Text uses the system font, and wide ones (DejaVu Sans on the CI
		// runner) wrap the hero to an extra line, so the margin under the fold is 20px
		expect(bottom).toBeLessThan(700);
	});

	test('the downloaded ZIP matches generateProject for Full, Acme, port 14000', async ({
		page
	}) => {
		await page.goto('/');
		await hydrated(page);
		await page.locator('#project-name').fill('Acme');
		await page.locator('label').filter({ hasText: 'Full' }).first().click();
		await page.locator('#advanced summary').click();
		await page.locator('#base-port').fill('14000');
		await page.locator('#base-port').blur();
		await expect(page).toHaveURL(/port=14000/);

		const [download] = await Promise.all([
			page.waitForEvent('download'),
			page.getByRole('button', { name: 'Download acme.zip' }).click()
		]);
		expect(download.suggestedFilename()).toBe('acme.zip');
		const zip = new Uint8Array(await readFile(await download.path()));

		const reference = await referenceProject({
			name: 'Acme',
			preset: 'full',
			frontend: true,
			basePort: 14000
		});
		const files = unzipSync(zip);
		const paths = Object.keys(files).sort();
		expect(paths.every((p) => p.startsWith('acme/'))).toBe(true);
		expect(paths.map((p) => p.slice('acme/'.length))).toEqual([...reference.keys()].sort());

		// 64-character tokens in the ZIP that the reference does not share are the secrets
		const secrets = new Set<string>();
		const referenceTokens = new Set<string>();
		const mismatches: string[] = [];
		for (const [path, expected] of reference) {
			const actual = files[`acme/${path}`];
			if (!actual) continue;
			if (typeof expected === 'string') {
				const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(actual);
				for (const match of text.matchAll(SECRET)) secrets.add(match[0]);
				for (const match of expected.matchAll(SECRET)) referenceTokens.add(match[0]);
				if (text.replace(SECRET, '<secret>') !== expected.replace(SECRET, '<secret>')) {
					mismatches.push(path);
				}
			} else if (Buffer.compare(Buffer.from(actual), Buffer.from(expected)) !== 0) {
				mismatches.push(path);
			}
		}
		expect(mismatches).toEqual([]);
		expect([...secrets].filter((token) => !referenceTokens.has(token))).toHaveLength(2);

		const modes = zipModes(zip);
		expect(modes.get('acme/setup.sh')).toBe(0o755);

		// Download hands over to next steps
		await expect(page.getByRole('heading', { name: 'Next steps for acme' })).toBeFocused();
	});

	test('share link round-trips through a reload', async ({ page }) => {
		// Record what the page writes to the clipboard
		await page.addInitScript(() => {
			Object.defineProperty(navigator, 'clipboard', {
				value: {
					writeText: async (text: string) => {
						(window as unknown as { copied: string }).copied = text;
					}
				}
			});
		});
		await page.goto('/');
		await hydrated(page);
		await page.locator('#project-name').fill('acme-shop');
		await page.locator('label').filter({ hasText: 'Minimal' }).first().click();
		await page.locator('label[for="feature-email"]').click();
		await page.getByRole('button', { name: 'Copy share link' }).click();
		await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
		const url = await page.evaluate(() => (window as unknown as { copied: string }).copied);
		expect(url).toContain('name=acme-shop');
		expect(url).not.toMatch(/superuser|@|Superuser123/i);

		await page.goto('about:blank');
		await page.goto(url);
		await hydrated(page);
		await expect(page.locator('#project-name')).toHaveValue('acme-shop');
		await expect(page.locator('#feature-email')).toBeChecked();
		await expect(page.locator('#feature-auth')).not.toBeChecked();
		await expect(page.locator('input[name="preset"]:checked')).toHaveCount(0);
		await expect(page.getByText(/^Custom selection, based on/)).toBeVisible();
	});

	const legacy = [
		{ query: '?preset=standard', preset: 'standard', frontend: false },
		{ query: '?preset=full', preset: 'full', frontend: false },
		{ query: '?preset=standard&frontend=1', preset: 'standard', frontend: true },
		{ query: '?features=auth,jobs', preset: null, frontend: false },
		{ query: '', preset: 'standard', frontend: true }
	];
	for (const link of legacy) {
		test(`legacy link "/${link.query}" keeps its meaning`, async ({ page }) => {
			await page.goto(`/${link.query}`);
			await hydrated(page);
			const checked = page.locator('input[name="preset"]:checked');
			if (link.preset) await expect(checked).toHaveValue(link.preset);
			else await expect(checked).toHaveCount(0);
			await expect(page.locator('input[name="architecture"]:checked')).toHaveValue(
				link.frontend ? 'frontend' : 'api'
			);
		});
	}

	test('keyboard: skip link, preset arrows, feature toggle, tabs, focus ring', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		await page.keyboard.press('Tab');
		await expect(page.getByRole('link', { name: 'Skip to generator' })).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.getByRole('link', { name: 'Skip to download' })).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(page.locator('#download')).toBeFocused();

		// Presets are native radios: arrows move the selection
		await page.locator('input[name="preset"][value="standard"]').focus();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('input[name="preset"][value="full"]')).toBeChecked();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('input[name="preset"][value="standard"]')).toBeChecked();

		// Space toggles a feature card
		await page.locator('#feature-2fa').focus();
		await page.keyboard.press('Space');
		await expect(page.locator('#feature-2fa')).toBeChecked();
		await expect(page.getByText(/^\+31 \/ -0 files: /)).toBeVisible({ timeout: 15000 });

		// Panel tabs follow the APG pattern
		await page.getByRole('tab', { name: 'Project' }).focus();
		await page.keyboard.press('ArrowRight');
		await expect(page.getByRole('tab', { name: /^Files/ })).toBeFocused();
		await expect(page.getByRole('tab', { name: /^Files/ })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await page.keyboard.press('Home');
		await expect(page.getByRole('tab', { name: 'Project' })).toHaveAttribute(
			'aria-selected',
			'true'
		);

		// Every stop in the first 120 tab presses shows a 2px ring on itself or its card
		await page.goto('/');
		await hydrated(page);
		const missing: string[] = [];
		for (let i = 0; i < 120; i++) {
			await page.keyboard.press('Tab');
			const result = await page.evaluate(() => {
				const active = document.activeElement as HTMLElement | null;
				if (!active || active === document.body) return null;
				let node: HTMLElement | null = active;
				for (let depth = 0; node && depth < 4; depth++, node = node.parentElement) {
					const style = getComputedStyle(node);
					if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2) return '';
				}
				return `${active.tagName.toLowerCase()}#${active.id} "${(active.textContent ?? '').trim().slice(0, 30)}"`;
			});
			if (result) missing.push(result);
		}
		expect(missing).toEqual([]);
	});

	test('no third-party requests on any route', async ({ page }) => {
		const external: string[] = [];
		page.on('request', (request) => {
			const { hostname, protocol } = new URL(request.url());
			if (protocol.startsWith('http') && hostname !== '127.0.0.1') external.push(request.url());
		});
		for (const path of ['/', '/faq', '/why', '/changelog', '/no/such/page']) {
			await page.goto(path);
			await page.waitForLoadState('networkidle');
		}
		expect(external).toEqual([]);
	});
});

test.describe('mobile', () => {
	test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

	test('files dialog opens, Escape closes it and focus returns', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		const opener = page.getByRole('button', { name: 'Preview files' });
		await opener.focus();
		await page.keyboard.press('Enter');
		const dialog = page.getByRole('dialog', { name: 'Files' });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole('button', { name: /^src, \d+ files$/ })).toBeVisible({
			timeout: 15000
		});
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		await expect(opener).toBeFocused();
	});

	test('the bottom bar appears once the panel download scrolls away', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		const bar = page.getByRole('button', { name: 'Download my-app.zip' }).last();
		await page.locator('#feature-claude').scrollIntoViewIfNeeded();
		await expect(bar).toBeVisible();
		await expect(bar).toBeInViewport();
	});
});

test.describe('without motion or JavaScript', () => {
	test('reduced motion: sections are visible without scrolling', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/');
		const hidden = await page.evaluate(
			() =>
				[...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
					(element) => getComputedStyle(element).opacity !== '1'
				).length
		);
		expect(hidden).toBe(0);
	});

	test('no JavaScript: every route shows its content', async ({ browser }) => {
		const context = await browser.newContext({ javaScriptEnabled: false });
		const page = await context.newPage();
		for (const path of ['/', '/faq', '/why', '/changelog', '/no/such/page']) {
			await page.goto(path);
			await expect(page.locator('h1')).toBeVisible();
			const hidden = await page.evaluate(
				() =>
					[...document.querySelectorAll<HTMLElement>('main *')].filter(
						(element) => getComputedStyle(element).opacity === '0'
					).length
			);
			expect(hidden, path).toBe(0);
		}
		await context.close();
	});
});

test.describe('links into the page', () => {
	test('a question link opens that question on /faq', async ({ page }) => {
		await page.goto('/faq#is-it-multi-tenant');
		await expect(page.locator('details#is-it-multi-tenant')).toHaveAttribute('open', '');
		await expect(page.getByText(/^Single tenant today\./)).toBeInViewport();
	});

	test('sections skipped by a jump are visible when scrolling back', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		await page.evaluate(() => (location.hash = '#fit'));
		await page.waitForTimeout(1000);
		const hidden = await page.evaluate(
			() =>
				[...document.querySelectorAll<HTMLElement>('#inside [data-reveal]')].filter(
					(element) => getComputedStyle(element).opacity !== '1'
				).length
		);
		expect(hidden).toBe(0);
	});
});

test.describe('sticky chrome', () => {
	test('the project panel sticks below the header from 1024px', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 720 });
		await page.goto('/');
		await page.mouse.wheel(0, 600);
		await expect
			.poll(async () => Math.round((await page.locator('#project-panel').boundingBox())?.y ?? 0))
			.toBe(72);
		const header = page.locator('header').first();
		expect((await header.boundingBox())?.height).toBe(56);
		expect(await header.evaluate((el) => getComputedStyle(el).backdropFilter)).toBe('blur(8px)');
	});

	test('short landscape: 48px header, panel and bar not sticky', async ({ page }) => {
		await page.setViewportSize({ width: 667, height: 375 });
		await page.goto('/');
		await hydrated(page);
		const header = await page.locator('header').first().boundingBox();
		expect(header?.height).toBe(48);
		await page.locator('#feature-claude').scrollIntoViewIfNeeded();
		await expect(page.locator('#download')).not.toBeInViewport();
		await expect(page.getByRole('button', { name: 'Download my-app.zip' })).toHaveCount(1);
	});
});

test.describe('last change', () => {
	test.use({ viewport: { width: 1280, height: 900 } });

	test('names a single toggle with exact counts, and undo restores it', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		await expect(page.getByRole('table', { name: 'Files per layer' })).toBeVisible({
			timeout: 15000
		});
		await page.locator('label[for="feature-2fa"]').click();
		await expect(page.getByText('+31 / -0 files: Two-factor authentication on')).toBeVisible();
		await page.getByRole('button', { name: 'Undo' }).click();
		await expect(page.getByText('Undone.')).toBeVisible();
		await expect(page.locator('#feature-2fa')).not.toBeChecked();
	});

	test('two quick toggles are counted together and both named', async ({ page }) => {
		await page.goto('/');
		await hydrated(page);
		await expect(page.getByRole('table', { name: 'Files per layer' })).toBeVisible({
			timeout: 15000
		});
		await page.locator('label[for="feature-2fa"]').click();
		await page.locator('label[for="feature-captcha"]').click();
		await expect(
			page.getByText(/^\+\d+ \/ -0 files: Two-factor authentication on, Captcha \(Turnstile\) on$/)
		).toBeVisible();
	});
});
