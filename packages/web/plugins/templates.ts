import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { TemplatePayload } from '../src/lib/engine/protocol.ts';

const BINARY_EXTENSIONS = new Set([
	'.png',
	'.ico',
	'.jpg',
	'.jpeg',
	'.gif',
	'.webp',
	'.woff',
	'.woff2',
	'.ttf',
	'.eot'
]);

/** Where SvelteKit's client build puts hashed assets (default `appDir`). */
const ASSETS_DIR = '_app/immutable/assets';

/** Dev server URLs; the build uses hashed file names under {@link ASSETS_DIR}. */
const DEV_JSON_URL = '/@netrock/templates.json';
const DEV_BIN_URL = '/@netrock/templates-bin.bin';

/** URLs and decompressed sizes of the template payload, exposed as `virtual:template-assets`. */
export interface TemplateAssets {
	jsonUrl: string;
	binUrl: string;
	jsonBytes: number;
	binBytes: number;
}

interface BuiltPayload {
	json: Buffer;
	bin: Buffer;
}

function listFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = resolve(dir, entry.name);
		return entry.isDirectory() ? listFiles(full) : [full];
	});
}

/** Packs `templates/` into a JSON document (text files) and one binary blob. */
export function buildPayload(templatesDir: string): BuiltPayload {
	const text: TemplatePayload['text'] = {};
	const bin: TemplatePayload['bin'] = {};
	const chunks: Buffer[] = [];
	let offset = 0;
	for (const full of listFiles(templatesDir).sort()) {
		const path = relative(templatesDir, full).replaceAll('\\', '/');
		if (BINARY_EXTENSIONS.has(extname(full))) {
			const data = readFileSync(full);
			bin[path] = [offset, data.length];
			chunks.push(data);
			offset += data.length;
		} else {
			text[path] = readFileSync(full, 'utf-8');
		}
	}
	const binary = Buffer.concat(chunks);
	const version = hash(Buffer.concat([Buffer.from(JSON.stringify(text)), binary]));
	const payload: TemplatePayload = { version, text, bin };
	return { json: Buffer.from(JSON.stringify(payload)), bin: binary };
}

function hash(data: Buffer): string {
	return createHash('sha256').update(data).digest('hex').slice(0, 10);
}

/**
 * Ships `templates/` as two hashed static assets the generator worker fetches:
 * `templates.<hash>.json` and `templates-bin.<hash>.bin`. Route code imports only
 * `virtual:template-assets` (`export const templateAssets: TemplateAssets`).
 * The dev server serves the same payload from middleware.
 */
export function netrockTemplates(options: { templatesDir: string }): Plugin {
	const virtualId = 'virtual:template-assets';
	const resolvedId = '\0' + virtualId;
	let command: 'build' | 'serve' = 'build';
	let payload: BuiltPayload | undefined;
	const getPayload = () => (payload ??= buildPayload(options.templatesDir));

	const assets = (): TemplateAssets & { jsonFile: string; binFile: string } => {
		const { json, bin } = getPayload();
		const jsonFile = `${ASSETS_DIR}/templates.${hash(json)}.json`;
		const binFile = `${ASSETS_DIR}/templates-bin.${hash(bin)}.bin`;
		const dev = command === 'serve';
		return {
			jsonFile,
			binFile,
			jsonUrl: dev ? DEV_JSON_URL : `/${jsonFile}`,
			binUrl: dev ? DEV_BIN_URL : `/${binFile}`,
			jsonBytes: json.length,
			binBytes: bin.length
		};
	};

	return {
		name: 'netrock-templates',
		configResolved(config) {
			command = config.command;
		},
		resolveId(id) {
			if (id === virtualId) return resolvedId;
		},
		load(id) {
			if (id !== resolvedId) return;
			const { jsonUrl, binUrl, jsonBytes, binBytes } = assets();
			return `export const templateAssets = ${JSON.stringify({ jsonUrl, binUrl, jsonBytes, binBytes })};`;
		},
		generateBundle() {
			// Emit once, from the client build; the server build only needs the URLs.
			if (this.environment.config.consumer !== 'client') return;
			const { jsonFile, binFile } = assets();
			const { json, bin } = getPayload();
			this.emitFile({ type: 'asset', fileName: jsonFile, source: json });
			this.emitFile({ type: 'asset', fileName: binFile, source: bin });
		},
		configureServer(server) {
			server.watcher.add(options.templatesDir);
			server.watcher.on('all', (_event, file) => {
				if (file.startsWith(options.templatesDir)) payload = undefined;
			});
			server.middlewares.use((req, res, next) => {
				const url = req.url?.split('?')[0];
				if (url !== DEV_JSON_URL && url !== DEV_BIN_URL) return next();
				const { json, bin } = getPayload();
				const isJson = url === DEV_JSON_URL;
				res.setHeader('Content-Type', isJson ? 'application/json' : 'application/octet-stream');
				res.setHeader('Cache-Control', 'no-store');
				res.end(isJson ? json : bin);
			});
		}
	};
}
