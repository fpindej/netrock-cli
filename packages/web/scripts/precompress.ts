/**
 * Writes `.gz` next to every compressible build file over 1 KB, for nginx `gzip_static`.
 * Runs after `vite build`.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { constants, gzipSync } from 'node:zlib';

const build = fileURLToPath(new URL('../build', import.meta.url));
const extensions = new Set(['.html', '.js', '.css', '.json', '.bin', '.svg', '.xml', '.txt']);
const MIN_BYTES = 1024;

function walk(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? walk(path) : [path];
	});
}

let count = 0;
let before = 0;
let after = 0;
for (const file of walk(build)) {
	if (!extensions.has(extname(file))) continue;
	const bytes = readFileSync(file);
	if (bytes.length < MIN_BYTES) continue;
	const gz = gzipSync(bytes, { level: constants.Z_BEST_COMPRESSION });
	if (gz.length >= bytes.length) continue;
	writeFileSync(`${file}.gz`, gz);
	count++;
	before += bytes.length;
	after += gz.length;
}
console.log(
	`Precompressed ${count} files: ${(before / 1024).toFixed(0)} KB to ${(after / 1024).toFixed(0)} KB`
);
