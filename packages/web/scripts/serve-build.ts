/**
 * Serves packages/web/build the way nginx.conf does: try $uri, $uri.html and $uri/index.html,
 * otherwise answer 404 with 404.html. Used by the Playwright smoke tests.
 *
 * Usage: pnpm exec tsx scripts/serve-build.ts [port]
 */
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../build', import.meta.url)));
const port = Number(process.argv[2] ?? process.env.PORT ?? 15500);

const types: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json',
	'.bin': 'application/octet-stream',
	'.svg': 'image/svg+xml',
	'.xml': 'application/xml',
	'.png': 'image/png',
	'.ico': 'image/x-icon',
	'.woff2': 'font/woff2',
	'.txt': 'text/plain; charset=utf-8',
	'.webmanifest': 'application/manifest+json'
};

function isFile(path: string): boolean {
	try {
		return statSync(path).isFile();
	} catch {
		return false;
	}
}

function resolveFile(pathname: string): string | null {
	const base = join(root, normalize(decodeURIComponent(pathname)));
	if (!base.startsWith(root)) return null;
	for (const candidate of [base, `${base}.html`, join(base, 'index.html')]) {
		if (isFile(candidate)) return candidate;
	}
	return null;
}

createServer((req, res) => {
	const { pathname } = new URL(req.url ?? '/', 'http://localhost');
	const file = resolveFile(pathname);
	const target = file ?? join(root, '404.html');
	res.statusCode = file ? 200 : 404;
	res.setHeader('Content-Type', types[extname(target)] ?? 'application/octet-stream');
	createReadStream(target).pipe(res);
}).listen(port, '127.0.0.1', () => {
	console.log(`Serving ${root} on http://127.0.0.1:${port}`);
});
