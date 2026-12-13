/**
 * Renders og/og.svg to static/og-preview.png (1200x630) with a local headless
 * Chrome or Chromium, so the site needs no image tooling at build or run time.
 *
 *   pnpm tsx packages/web/scripts/render-og.ts
 *
 * Set CHROME_PATH to use a specific browser binary.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WIDTH = 1200;
const HEIGHT = 630;

const webDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const svgPath = join(webDir, 'og/og.svg');
const fontPath = join(webDir, 'static/fonts/jbmono-var-latin.woff2');
const outPath = join(webDir, 'static/og-preview.png');

const CANDIDATES = [
	process.env.CHROME_PATH,
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'/Applications/Chromium.app/Contents/MacOS/Chromium',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium',
	'/usr/bin/chromium-browser'
];

const chrome = CANDIDATES.find((path): path is string => !!path && existsSync(path));
if (!chrome) {
	console.error('No Chrome or Chromium found. Set CHROME_PATH to a browser binary.');
	process.exit(1);
}

// Inline the self-hosted mono font so the card never falls back to a system face
const font = readFileSync(fontPath).toString('base64');
const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: 'JetBrains Mono'; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 400 700; }
html, body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #0b0d10; }
svg { display: block; }
</style></head><body>${readFileSync(svgPath, 'utf-8')}</body></html>`;

const workDir = mkdtempSync(join(tmpdir(), 'netrock-og-'));
try {
	const page = join(workDir, 'og.html');
	writeFileSync(page, html);
	const result = spawnSync(
		chrome,
		[
			'--headless=new',
			'--disable-gpu',
			'--hide-scrollbars',
			'--force-device-scale-factor=1',
			`--window-size=${WIDTH},${HEIGHT}`,
			'--virtual-time-budget=2000',
			`--user-data-dir=${join(workDir, 'profile')}`,
			`--screenshot=${outPath}`,
			pathToFileURL(page).href
		],
		{ stdio: 'inherit' }
	);
	if (result.status !== 0) {
		console.error(`Chrome exited with status ${result.status ?? 'unknown'}`);
		process.exit(1);
	}
	console.log(`Wrote ${outPath}`);
} finally {
	rmSync(workDir, { recursive: true, force: true });
}
