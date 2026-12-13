import { describe, it, expect, beforeAll } from 'vitest';
import { resolve } from 'node:path';
import { generateProject } from '../../src/engine/generator.js';
import { registerAllManifests } from '../../src/manifests/index.js';
import { createFsSource } from '../../src/engine/fs-source.js';
import { featureDefinitions } from '../../src/features/definitions.js';
import { presets } from '../../src/presets/index.js';
import { resolveFeatures } from '../../src/graph/resolver.js';
import type { TemplateSource } from '../../src/engine/types.js';
import type { FeatureId } from '../../src/features/types.js';

let source: TemplateSource;

function generatePaths(features: FeatureId[]): string[] {
	const result = generateProject(
		{ projectName: 'MyProject', features: resolveFeatures(new Set<FeatureId>(features)) },
		source
	);
	return [...result.files.map((f) => f.path), ...result.binaryFiles.map((f) => f.path)];
}

/** Folders (with trailing slash) holding a `.csproj` among the given paths. */
function projectDirs(paths: string[]): string[] {
	return paths.filter((p) => p.endsWith('.csproj')).map((p) => p.slice(0, p.lastIndexOf('/') + 1));
}

const combos: { name: string; features: FeatureId[] }[] = [
	...presets.map((preset) => ({ name: `preset ${preset.id}`, features: preset.features })),
	...featureDefinitions
		.filter((f) => !f.required)
		.map((f) => ({ name: `core + ${f.id}`, features: ['core', f.id] as FeatureId[] }))
];

describe('files inside .NET project folders', () => {
	let allProjectDirs: string[];

	beforeAll(() => {
		registerAllManifests();
		source = createFsSource(resolve(__dirname, '../../../../templates'));
		allProjectDirs = projectDirs(generatePaths(featureDefinitions.map((f) => f.id)));
	});

	it.each(combos)('$name ships no file of a project it does not ship', ({ features }) => {
		const paths = generatePaths(features);
		const shipped = new Set(projectDirs(paths));
		const orphans = paths.filter((path) => {
			const owner = allProjectDirs
				.filter((dir) => path.startsWith(dir))
				.sort((a, b) => b.length - a.length)[0];
			return owner !== undefined && !shipped.has(owner);
		});
		expect(orphans).toEqual([]);
	});
});
