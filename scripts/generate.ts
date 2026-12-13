#!/usr/bin/env tsx
import { input, select, checkbox, confirm, Separator } from '@inquirer/prompts';
import { resolve, relative } from 'node:path';
import { existsSync, readdirSync } from 'node:fs';
import {
	generateProject,
	registerAllManifests,
	resolveFeatures,
	featureDefinitions,
	presets,
	deriveNames,
	validateProjectName,
	validateBasePort,
	getNextSteps,
	DEFAULT_BASE_PORT
} from '@netrock/core';
import { createFsSource, writeProject } from '@netrock/core/node';
import type { FeatureId, FeatureGroup } from '@netrock/core';

const groupLabels: Record<FeatureGroup, string> = {
	core: 'Core',
	authentication: 'Authentication',
	infrastructure: 'Infrastructure',
	tooling: 'Tooling',
	frontend: 'Frontend'
};

const groupOrder: FeatureGroup[] = [
	'core',
	'authentication',
	'infrastructure',
	'tooling',
	'frontend'
];

async function main(): Promise<void> {
	console.log('\nNetrock Project Generator\n');

	// 1. Project name
	const projectName = await input({
		message: 'Project name (PascalCase, e.g. Acme; my-app becomes MyApp)',
		default: 'MyApp',
		validate: (value) => validateProjectName(value) ?? true
	});

	// 2. Base port
	const portAnswer = await input({
		message: `Base port (the stack uses base to base+10)`,
		default: String(DEFAULT_BASE_PORT),
		validate: (value) =>
			/^\d+$/.test(value.trim()) ? (validateBasePort(Number(value)) ?? true) : 'Enter a number'
	});
	const basePort = Number(portAnswer.trim());

	// 3. Preset or custom
	const mode = await select({
		message: 'Configuration',
		choices: [
			...presets.map((p) => ({
				name: `${p.name} - ${p.description}`,
				value: p.id
			})),
			{ name: 'Custom - pick features individually', value: 'custom' }
		]
	});

	let selectedFeatures: Set<FeatureId>;
	let featureOptions: Map<FeatureId, Set<string>> | undefined;

	if (mode === 'custom') {
		// Group features for the picker
		const choices = groupOrder.flatMap((group) => {
			const groupFeatures = featureDefinitions.filter((f) => f.group === group);
			if (groupFeatures.length === 0) return [];

			return [
				new Separator(groupLabels[group]),
				...groupFeatures.map((f) => ({
					name: `${f.name} - ${f.description}`,
					value: f.id,
					checked: f.defaultEnabled,
					disabled: f.required ? ('(required)' as const) : (false as const)
				}))
			];
		});

		const picked = await checkbox({
			message: 'Features (space to toggle, enter to confirm)',
			choices
		});

		selectedFeatures = resolveFeatures(new Set(picked));

		// Sub-options (e.g. OAuth providers) for selected features that have them
		featureOptions = new Map();
		for (const definition of featureDefinitions) {
			if (!definition.options || !selectedFeatures.has(definition.id)) continue;
			const opts = await checkbox({
				message: `${definition.name}: options`,
				choices: definition.options.map((o) => ({
					name: o.name,
					value: o.id,
					checked: o.defaultEnabled
				})),
				validate: (items) => (items.length > 0 ? true : 'Pick at least one')
			});
			featureOptions.set(definition.id, new Set(opts));
		}
	} else {
		const preset = presets.find((p) => p.id === mode);
		if (!preset) throw new Error(`Unknown preset: ${mode}`);
		selectedFeatures = resolveFeatures(new Set(preset.features));
		featureOptions = new Map();
		for (const [id, opts] of Object.entries(preset.featureOptions ?? {})) {
			if (opts) featureOptions.set(id as FeatureId, new Set(opts));
		}

		const withFrontend = await confirm({
			message: 'Include the SvelteKit frontend?',
			default: true
		});
		if (withFrontend)
			selectedFeatures = resolveFeatures(new Set([...selectedFeatures, 'frontend']));
	}

	// 4. Output directory
	const defaultDir = resolve('output', deriveNames(projectName).pascalCase);
	const outputDir = await input({
		message: 'Output directory',
		default: defaultDir,
		// Writing over an earlier generation would leave its stale files (dropped features,
		// migrations and .git from setup) mixed into the new project, so require an empty one
		validate: (value) => {
			const dir = resolve(value);
			return existsSync(dir) && readdirSync(dir).length > 0
				? `${dir} is not empty. Pick an empty or new directory.`
				: true;
		}
	});
	const resolvedOutput = resolve(outputDir);

	// 5. Generate
	console.log('\nGenerating...\n');

	registerAllManifests();
	const templatesDir = resolve(import.meta.dirname!, '..', 'templates');
	const source = createFsSource(templatesDir);

	const result = generateProject(
		{ projectName, features: selectedFeatures, featureOptions, basePort },
		source
	);

	writeProject(result, resolvedOutput);

	// 6. Summary
	const effectiveSet = new Set(result.summary.enabledFeatures);
	const skipped = [...selectedFeatures].filter((f) => !effectiveSet.has(f));
	const featureNames = featureDefinitions.filter((f) => effectiveSet.has(f.id)).map((f) => f.name);

	const { ports } = result;
	console.log(`Project:    ${result.names.pascalCase} (slug ${result.names.kebabCase})`);
	console.log(`Output:     ${resolvedOutput}`);
	console.log(`Files:      ${result.summary.totalFiles}`);
	console.log(`Features:   ${featureNames.join(', ')}`);
	console.log(`Ports:      ${ports.base}-${ports.resourceService}`);

	if (skipped.length > 0) {
		const skippedNames = featureDefinitions
			.filter((f) => skipped.includes(f.id))
			.map((f) => f.name);
		console.log(`\nSkipped (not yet implemented): ${skippedNames.join(', ')}`);
	}

	const repoRoot = resolve(import.meta.dirname!, '..');
	const insideRepo = !relative(repoRoot, resolvedOutput).startsWith('..');
	const cdPath = relative(process.cwd(), resolvedOutput) || '.';
	const next = getNextSteps({ names: result.names, ports, features: effectiveSet });
	const step = (id: 'setup' | 'run') => next.steps.find((s) => s.id === id);
	const setup = step('setup');
	const run = step('run');

	console.log('\nNext steps:\n');
	console.log(`  You need: ${next.prerequisites.map((p) => p.label).join(', ')}\n`);
	console.log(`  cd ${cdPath.includes(' ') ? `"${cdPath}"` : cdPath}`);
	if (setup) {
		if (insideRepo) {
			console.log(`  ${setup.command.posix} --no-commit`);
			console.log('  (inside the netrock-cli repository: move the project to its own folder');
			console.log('  to get a git repository and commit)');
		} else {
			console.log(`  ${setup.command.posix}   (Windows: ${setup.command.windows})`);
		}
		console.log(`\n  ${setup.caption}\n`);
	}
	if (run) {
		console.log(`  ${run.command.posix}`);
		console.log(`\n  ${run.caption}\n`);
	}
	const width = Math.max(...next.urls.map((u) => u.label.length)) + 2;
	for (const url of next.urls) {
		console.log(`  ${url.label.padEnd(width)}${url.url}`);
	}
	if (next.signIn) console.log(`\n  ${next.signIn}`);
	console.log();
}

main().catch((error: unknown) => {
	if (error instanceof Error && error.message === 'User force closed the prompt with 0 null') {
		console.log('\nAborted.');
		process.exit(0);
	}
	console.error(error);
	process.exit(1);
});
