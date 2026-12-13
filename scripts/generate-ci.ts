#!/usr/bin/env tsx
/**
 * Non-interactive project generation for CI and scripts.
 *
 * Usage:
 *   generate-ci.ts --name <Name> --output <dir> [--preset <id>] [--features <a,b>]
 *                  [--options <feature:opt1,opt2;feature2:opt>] [--port <base>]
 *
 * --preset and --features combine: --preset full --features frontend is the full
 * preset plus the frontend. Dependencies are always resolved. --options replaces
 * the default options of each feature it names (e.g. --options oauth:google,github).
 */
import { resolve } from 'node:path';
import { existsSync, readdirSync } from 'node:fs';
import { parseArgs } from 'node:util';
import {
	generateProject,
	registerAllManifests,
	resolveFeatures,
	featureDefinitions,
	presets,
	validateProjectName,
	validateBasePort,
	DEFAULT_BASE_PORT
} from '@netrock/core';
import { createFsSource, writeProject } from '@netrock/core/node';
import type { FeatureId } from '@netrock/core';

const USAGE = `Usage: generate-ci.ts --name <Name> --output <dir> [--preset <${presets.map((p) => p.id).join('|')}>]
                      [--features <a,b,...>] [--options <feature:opt1,opt2;feature2:opt>]
                      [--port <base port, default ${DEFAULT_BASE_PORT}>]`;

function fail(message: string): never {
	console.error(message);
	console.error(USAGE);
	process.exit(2);
}

const { values } = parseArgs({
	options: {
		name: { type: 'string' },
		preset: { type: 'string' },
		features: { type: 'string' },
		options: { type: 'string' },
		port: { type: 'string' },
		output: { type: 'string' },
		help: { type: 'boolean', short: 'h' }
	}
});

if (values.help) {
	console.log(USAGE);
	process.exit(0);
}

if (!values.name || !values.output) fail('--name and --output are required.');
if (!values.preset && !values.features) fail('Pass --preset, --features or both.');

const nameError = validateProjectName(values.name);
if (nameError) fail(`Invalid --name: ${nameError}`);

const basePort = values.port === undefined ? DEFAULT_BASE_PORT : Number(values.port);
const portError = validateBasePort(basePort);
if (portError) fail(`Invalid --port: ${portError}`);

const knownFeatures = new Map(featureDefinitions.map((f) => [f.id, f]));
const requested = new Set<FeatureId>();
const featureOptions = new Map<FeatureId, Set<string>>();

if (values.preset) {
	const preset = presets.find((p) => p.id === values.preset);
	if (!preset) fail(`Unknown --preset: ${values.preset}`);
	for (const id of preset.features) requested.add(id);
	for (const [id, opts] of Object.entries(preset.featureOptions ?? {})) {
		if (opts) featureOptions.set(id as FeatureId, new Set(opts));
	}
}

for (const raw of (values.features ?? '').split(',')) {
	const id = raw.trim();
	if (!id) continue;
	if (!knownFeatures.has(id as FeatureId)) fail(`Unknown feature: ${id}`);
	requested.add(id as FeatureId);
}

for (const group of (values.options ?? '').split(';')) {
	if (!group.trim()) continue;
	const [rawId, rawOpts = ''] = group.split(':');
	const id = (rawId ?? '').trim() as FeatureId;
	const definition = knownFeatures.get(id);
	if (!definition?.options) fail(`--options: ${id || '(empty)'} is not a feature with options`);
	const valid = new Set(definition.options.map((o) => o.id));
	const opts = rawOpts
		.split(',')
		.map((o) => o.trim())
		.filter(Boolean);
	if (opts.length === 0) fail(`--options: no options given for ${id}`);
	for (const opt of opts) {
		if (!valid.has(opt)) fail(`--options: unknown option ${id}:${opt}`);
	}
	featureOptions.set(id, new Set(opts));
	requested.add(id);
}

const outputDir = resolve(values.output);
if (existsSync(outputDir) && readdirSync(outputDir).length > 0) {
	fail(`Output directory is not empty: ${outputDir}`);
}

registerAllManifests();
const templatesDir = resolve(import.meta.dirname!, '..', 'templates');
const result = generateProject(
	{
		projectName: values.name,
		features: resolveFeatures(requested),
		featureOptions,
		basePort
	},
	createFsSource(templatesDir)
);

writeProject(result, outputDir);

const { ports } = result;
console.log(`Generated ${result.summary.totalFiles} files to ${outputDir}`);
console.log(`Project:  ${result.names.pascalCase} (slug ${result.names.kebabCase})`);
console.log(`Features: ${result.summary.enabledFeatures.join(', ')}`);
for (const [id, opts] of featureOptions) {
	if (result.summary.enabledFeatures.includes(id)) {
		console.log(`Options:  ${id}: ${[...opts].join(', ')}`);
	}
}
console.log(
	[
		`Ports:    frontend ${ports.frontend}, dashboard ${ports.dashboard}, api ${ports.api},`,
		`pgAdmin ${ports.pgAdmin}, postgres ${ports.postgres}, storage ${ports.storage},`,
		`storage console ${ports.storageConsole}, mailpit smtp ${ports.mailpitSmtp},`,
		`mailpit ${ports.mailpit}, otlp ${ports.otlp}, resource service ${ports.resourceService}`
	].join(' ')
);
