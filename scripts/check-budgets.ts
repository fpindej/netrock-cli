/**
 * Checks the static site build against the performance budgets.
 *
 * Usage: pnpm --filter @netrock/web build && pnpm tsx scripts/check-budgets.ts
 * Exits non-zero when a budget is exceeded.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, 'packages/web/build');
const KB = 1024;

const budgets = {
	homeJs: 90 * KB,
	contentInlineJs: 1 * KB,
	css: 20 * KB,
	font: 45 * KB,
	html: 30 * KB,
	worker: 60 * KB
};

const contentPages = ['faq.html', 'why.html', 'changelog.html', '404.html'];
const pages = ['index.html', ...contentPages];

interface Result {
	name: string;
	value: number;
	limit: number | null;
}

const results: Result[] = [];
const problems: string[] = [];

function gzip(bytes: Buffer | string): number {
	return gzipSync(bytes, { level: 9 }).length;
}

function walk(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? walk(path) : [path];
	});
}

/** Maps a root-relative URL (`/_app/...`) to a file in the build. */
function fileOf(url: string): string {
	return join(build, url.split(/[?#]/)[0] ?? url);
}

/** A JS file plus everything it imports statically, as build paths. */
function staticClosure(entries: string[]): Set<string> {
	const seen = new Set<string>();
	const queue = [...entries];
	while (queue.length > 0) {
		const file = queue.pop();
		if (!file || seen.has(file) || !existsSync(file)) continue;
		seen.add(file);
		const code = readFileSync(file, 'utf-8');
		// `import{a}from"./x.js"`, `import"./x.js"` and `export*from"./x.js"`; not import()
		for (const match of code.matchAll(
			/(?:import|export)\s*(?:[\w*{},\s$]*from\s*)?["']([^"']+\.js)["']/g
		)) {
			const spec = match[1];
			if (!spec || !spec.startsWith('.')) continue;
			queue.push(join(dirname(file), spec));
		}
	}
	return seen;
}

function attr(tag: string, name: string): string | null {
	return new RegExp(`\\s${name}=["']([^"']*)["']`, 'i').exec(tag)?.[1] ?? null;
}

/** Script and modulepreload URLs plus the inline scripts of an HTML page. */
function scriptsOf(html: string): { urls: string[]; inline: string[] } {
	const urls: string[] = [];
	const inline: string[] = [];
	for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
		const tag = match[0];
		if (attr(tag, 'rel') === 'modulepreload') urls.push(attr(tag, 'href') ?? '');
	}
	for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
		const tag = match[1] ?? '';
		const body = match[2] ?? '';
		const src = attr(` ${tag}`, 'src');
		if (src) urls.push(src);
		else if (!/type=["']application\/(ld\+)?json["']/i.test(tag)) {
			inline.push(body);
			// SvelteKit's boot script imports the entry modules
			for (const imported of body.matchAll(/import\(["']([^"']+\.js)["']\)/g)) {
				if (imported[1]) urls.push(imported[1]);
			}
		}
	}
	return { urls: urls.filter(Boolean), inline };
}

function check(name: string, value: number, limit: number | null): void {
	results.push({ name, value, limit });
	if (limit !== null && value > limit)
		problems.push(`${name}: ${format(value)} > ${format(limit)}`);
}

function format(bytes: number): string {
	return `${(bytes / KB).toFixed(1)} KB`;
}

if (!existsSync(join(build, 'index.html'))) {
	console.error(
		`No build at ${relative(root, build)}. Run pnpm --filter @netrock/web build first.`
	);
	process.exit(1);
}

// Initial JS on the home page: every module in the HTML's static graph
const home = readFileSync(join(build, 'index.html'), 'utf-8');
const homeScripts = scriptsOf(home);
const homeModules = staticClosure(homeScripts.urls.map(fileOf));
check(
	'Initial JS on / (gzip)',
	[...homeModules].reduce((sum, file) => sum + gzip(readFileSync(file)), 0) +
		homeScripts.inline.reduce((sum, code) => sum + gzip(code), 0),
	budgets.homeJs
);

// Content pages ship no app JS
for (const page of contentPages) {
	const { urls, inline } = scriptsOf(readFileSync(join(build, page), 'utf-8'));
	check(`App JS on /${page.replace('.html', '')} (files)`, urls.length, 0);
	check(
		`Inline JS on /${page.replace('.html', '')}`,
		inline.reduce((sum, code) => sum + Buffer.byteLength(code), 0),
		budgets.contentInlineJs
	);
}

const files = walk(build);

check(
	'CSS total (gzip)',
	files.filter((f) => f.endsWith('.css')).reduce((sum, f) => sum + gzip(readFileSync(f)), 0),
	budgets.css
);

const fonts = files.filter((f) => /\.(woff2?|ttf|otf)$/.test(f));
check('Font files', fonts.length, 1);
for (const font of fonts) check(`Font ${posix.basename(font)}`, statSync(font).size, budgets.font);

for (const page of pages) {
	check(`HTML ${page} (gzip)`, gzip(readFileSync(join(build, page))), budgets.html);
}

const workers = files.filter((f) => f.includes(`${join('_app', 'immutable', 'workers')}`));
const workerEntries = workers.filter((f) => f.endsWith('.js') && /generator\.worker/.test(f));
check('Worker entries', workerEntries.length, 1);
check(
	'Worker JS (gzip)',
	[...staticClosure(workerEntries)].reduce((sum, file) => sum + gzip(readFileSync(file)), 0),
	budgets.worker
);

const templates = files.filter((f) => /templates(-bin)?\.[\w-]+\.(json|bin)$/.test(f));
check('Template assets', templates.length, 2);
check(
	'Templates JSON + bin (brotli, reported)',
	templates.reduce((sum, f) => sum + brotliCompressSync(readFileSync(f)).length, 0),
	null
);

// No third-party resources: scripts, styles, fonts, images, icons and manifests are same-origin
const external: string[] = [];
for (const page of pages) {
	const html = readFileSync(join(build, page), 'utf-8');
	for (const match of html.matchAll(/<(script|link|img|source|iframe|video|audio)\b[^>]*>/gi)) {
		const tag = match[0];
		const url = attr(tag, 'src') ?? (match[1]?.toLowerCase() === 'link' ? attr(tag, 'href') : null);
		const rel = attr(tag, 'rel') ?? '';
		if (rel === 'canonical' || rel === 'alternate') continue;
		if (url && /^(https?:)?\/\//i.test(url)) external.push(`${page}: ${url}`);
	}
}
for (const file of files.filter((f) => f.endsWith('.css'))) {
	for (const match of readFileSync(file, 'utf-8').matchAll(
		/url\(\s*["']?((?:https?:)?\/\/[^"')]+)/gi
	)) {
		external.push(`${relative(build, file)}: ${match[1]}`);
	}
}
check('Third-party resources', external.length, 0);
for (const url of external) problems.push(`Third-party resource: ${url}`);

const width = Math.max(...results.map((r) => r.name.length));
for (const { name, value, limit } of results) {
	const isCount = /\((files)\)|entries|assets|resources|Font files/.test(name);
	const shown = isCount ? String(value) : format(value);
	const max = limit === null ? 'reported' : isCount ? `max ${limit}` : `max ${format(limit)}`;
	const status = limit === null ? '    ' : value <= limit ? 'ok  ' : 'FAIL';
	console.log(`${status} ${name.padEnd(width)}  ${shown.padStart(9)}  (${max})`);
}

if (problems.length > 0) {
	console.error(
		`\n${problems.length} budget problem(s):\n${problems.map((p) => `  ${p}`).join('\n')}`
	);
	process.exit(1);
}
