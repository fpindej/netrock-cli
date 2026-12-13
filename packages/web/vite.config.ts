import adapter from '@sveltejs/adapter-static';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import { netrockStats } from './plugins/stats.ts';
import { netrockTemplates } from './plugins/templates.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'));
const templatesDir = resolve(__dirname, '../../templates');

function netrockChangelog(): Plugin {
	const virtualId = 'virtual:changelog';
	const resolvedId = '\0' + virtualId;
	const changelogPath = resolve(__dirname, '../../CHANGELOG.md');

	return {
		name: 'netrock-changelog',
		resolveId(id) {
			if (id === virtualId) return resolvedId;
		},
		load(id) {
			if (id === resolvedId) {
				const content = readFileSync(changelogPath, 'utf-8');
				return `export default ${JSON.stringify(content)};`;
			}
		}
	};
}

export default defineConfig({
	worker: { format: 'es' },
	plugins: [
		tailwindcss(),
		netrockChangelog(),
		netrockTemplates({ templatesDir }),
		netrockStats({ templatesDir, siteVersion: pkg.version }),
		sveltekit({
			adapter: adapter(),
			// nginx serves 404.html at any missing path, so asset URLs must be root-relative
			paths: { relative: false }
		})
	]
});
