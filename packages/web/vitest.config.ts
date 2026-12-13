import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const core = (file: string) => fileURLToPath(new URL(`../core/src/${file}`, import.meta.url));

export default defineConfig({
	resolve: {
		// Test against core sources so `pnpm test` does not need a built core
		alias: [
			{ find: /^@netrock\/core$/, replacement: core('index.ts') },
			{ find: /^@netrock\/core\/node$/, replacement: core('node.ts') }
		]
	},
	test: {
		include: ['src/**/*.test.ts']
	}
});
