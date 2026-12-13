import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['tests/**/*.test.ts'],
		// These build and test generated .NET projects: run them with `pnpm test:matrix`
		exclude: [
			'tests/integration/dotnet-matrix.test.ts',
			'tests/integration/core-dotnet-build.test.ts'
		]
	}
});
