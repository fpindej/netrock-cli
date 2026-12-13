#!/usr/bin/env tsx
/**
 * Parity check: generates the full preset (every feature, every option, frontend on)
 * and compares it file by file with a netrock checkout initialized by its own init.sh.
 *
 * Every difference must be an intended effect of the generator. Intended differences
 * are listed in INTENDED below, each with its reason.
 *
 * Usage:
 *   git clone ~/netrock /tmp/ref && (cd /tmp/ref && ./init.sh --name Acme --port 14000 --yes)
 *   pnpm --filter @netrock/core build
 *   pnpm tsx scripts/parity.ts --reference /tmp/ref [--name Acme] [--port 14000]
 *
 * Single files (rendered straight from templates/, manifests ignored):
 *   pnpm tsx scripts/parity.ts --reference /tmp/ref --file templates/<path> [--file ...]
 * Render one template for a feature set (dependencies are resolved, every option on):
 *   pnpm tsx scripts/parity.ts --reference /tmp/ref --render templates/<path> --features core,auth
 *
 * Exit code 0 when no unintended difference remains, 1 otherwise.
 */
import { resolve, join } from 'node:path';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import {
	generateProject,
	registerAllManifests,
	resolveFeatures,
	presets,
	featureDefinitions,
	getManifests,
	processTemplate,
	removeDanglingJsonCommas,
	substituteNamespace,
	substitutePlaceholders,
	DEFAULT_SUPERUSER
} from '@netrock/core';
import { createFsSource } from '@netrock/core/node';
import type { FeatureId } from '@netrock/core';

/** Paths that differ on purpose, with the reason. Globs: a trailing `/` matches a directory. */
const INTENDED: { path: string; side: 'reference' | 'generated'; reason: string }[] = [
	{
		path: 'src/backend/{Name}.Infrastructure/Persistence/Migrations/',
		side: 'reference',
		reason: 'The initial migration depends on the selected features; setup.sh creates it.'
	},
	{
		path: 'setup.sh',
		side: 'generated',
		reason: 'Runs the tool-dependent init steps (restore, build, migration, tests, commit).'
	},
	{ path: 'setup.ps1', side: 'generated', reason: 'PowerShell twin of setup.sh.' }
];

const SECRET_RE = /("(?:Key|EncryptionKey)":\s*")[A-Za-z0-9]{64}(")/g;

const { values } = parseArgs({
	options: {
		reference: { type: 'string' },
		name: { type: 'string', default: 'Acme' },
		port: { type: 'string', default: '14000' },
		file: { type: 'string', multiple: true },
		render: { type: 'string' },
		features: { type: 'string' },
		quiet: { type: 'boolean', default: false }
	}
});

if (!values.reference) {
	console.error(
		'Usage: parity.ts --reference <initialized netrock dir> [--name Acme] [--port 14000]'
	);
	process.exit(2);
}

const referenceDir = resolve(values.reference);
const name = values.name!;
const basePort = Number(values.port);

const full = presets.find((p) => p.id === 'full');
if (!full) throw new Error('full preset not found');

const allOptions = new Map<FeatureId, Set<string>>();
for (const def of featureDefinitions) {
	if (def.options) allOptions.set(def.id, new Set(def.options.map((o) => o.id)));
}

registerAllManifests();
const templatesDir = resolve(import.meta.dirname!, '..', 'templates');
const features = resolveFeatures(new Set<FeatureId>([...full.features, 'frontend']));
const project = generateProject(
	{ projectName: name, features, featureOptions: allOptions, basePort },
	createFsSource(templatesDir)
);

const generated = new Map<string, Buffer>();
for (const f of project.files) generated.set(f.path, Buffer.from(f.content, 'utf-8'));
for (const f of project.binaryFiles) generated.set(f.path, Buffer.from(f.data));

const referenceFiles = execFileSync('git', ['-C', referenceDir, 'ls-files'], { encoding: 'utf-8' })
	.split('\n')
	.filter((p) => p.length > 0 && existsSync(join(referenceDir, p)));

function intended(path: string, side: 'reference' | 'generated'): string | undefined {
	for (const entry of INTENDED) {
		if (entry.side !== side) continue;
		const pattern = entry.path.replaceAll('{Name}', project.names.pascalCase);
		if (pattern.endsWith('/') ? path.startsWith(pattern) : path === pattern) return entry.reason;
	}
	return undefined;
}

function normalize(content: Buffer, path: string): Buffer {
	if (!path.endsWith('.json')) return content;
	return Buffer.from(content.toString('utf-8').replace(SECRET_RE, '$1<secret>$2'), 'utf-8');
}

let scratchDir: string | undefined;
const scratch = (): string => (scratchDir ??= mkdtempSync(join(tmpdir(), 'netrock-parity-')));
function showDiff(path: string, ours: Buffer): void {
	if (values.quiet) return;
	const ourPath = join(scratch(), 'generated', path);
	mkdirSync(dirname(ourPath), { recursive: true });
	writeFileSync(ourPath, ours);
	const refPath = join(referenceDir, path);
	const tmpRef = join(scratch(), 'reference', path);
	mkdirSync(dirname(tmpRef), { recursive: true });
	writeFileSync(tmpRef, normalize(readFileSync(refPath), path));
	const out = spawnSync(
		'diff',
		['-u', '--label', `reference/${path}`, '--label', `generated/${path}`, tmpRef, ourPath],
		{
			encoding: 'utf-8'
		}
	);
	console.log(out.stdout);
}

let unintended = 0;

/** Renders one template file the way the generator would with the given tags, ignoring manifests. */
function renderTemplate(templatePath: string, tags: Set<string>): Buffer {
	const raw = readFileSync(join(templatesDir, templatePath));
	if (raw.includes(0)) return raw;
	let processed = processTemplate(raw.toString('utf-8'), tags);
	if (templatePath.endsWith('.json')) processed = removeDanglingJsonCommas(processed);
	const content = substitutePlaceholders(substituteNamespace(processed, project.names), {
		names: project.names,
		ports: project.ports,
		secrets: project.secrets,
		superuser: DEFAULT_SUPERUSER
	});
	return Buffer.from(content, 'utf-8');
}

function tagsFor(featureSet: Set<FeatureId>, options: Map<FeatureId, Set<string>>): Set<string> {
	const tags = new Set<string>(featureSet);
	for (const [featureId, opts] of options) {
		if (!featureSet.has(featureId)) continue;
		for (const opt of opts) tags.add(`${featureId}:${opt}`);
	}
	return tags;
}

const manifestPaths = new Set<string>();
for (const manifest of getManifests().values()) {
	for (const entry of manifest.files) manifestPaths.add(entry.path);
}

if (values.render) {
	const requested = (values.features ?? 'core')
		.split(',')
		.map((f) => f.trim())
		.filter(Boolean) as FeatureId[];
	const featureSet = resolveFeatures(new Set<FeatureId>(requested));
	const tags = tagsFor(featureSet, allOptions);
	process.stdout.write(renderTemplate(values.render.replace(/^templates\//, ''), tags));
	process.exit(0);
}

const onlyFiles = values.file?.map((p) => p.replace(/^templates\//, ''));

if (onlyFiles) {
	const fullTags = tagsFor(features, allOptions);
	for (const templatePath of onlyFiles) {
		const path = templatePath.replaceAll('MyProject', project.names.pascalCase);
		const inManifest = manifestPaths.has(templatePath) ? '' : ' [not in any manifest yet]';
		const tplExists = existsSync(join(templatesDir, templatePath));
		const refExists = existsSync(join(referenceDir, path));
		if (!tplExists && !refExists) {
			console.log(`ABSENT BOTH   ${path} (no template, not in the reference)`);
			continue;
		}
		if (!tplExists) {
			console.log(`NO TEMPLATE   ${path} (in the reference)`);
			unintended++;
			continue;
		}
		const ours = normalize(renderTemplate(templatePath, fullTags), path);
		if (!refExists) {
			const reason = intended(path, 'generated');
			console.log(
				`${reason ? 'INTENDED' : 'EXTRA   '}      ${path}${reason ? ` (${reason})` : ' (not in the reference)'}${inManifest}`
			);
			if (!reason) unintended++;
		} else if (!normalize(readFileSync(join(referenceDir, path)), path).equals(ours)) {
			console.log(`DIFFERS       ${path}${inManifest}`);
			showDiff(path, ours);
			unintended++;
		} else {
			console.log(`OK            ${path}${inManifest}`);
		}
	}
} else {
	const refSet = new Set(referenceFiles);
	for (const path of referenceFiles) {
		const ours = generated.get(path);
		if (!ours) {
			const reason = intended(path, 'reference');
			if (reason) continue;
			console.log(`ONLY IN REFERENCE  ${path}`);
			unintended++;
			continue;
		}
		if (!normalize(readFileSync(join(referenceDir, path)), path).equals(normalize(ours, path))) {
			console.log(`DIFFERS            ${path}`);
			showDiff(path, normalize(ours, path));
			unintended++;
		}
	}
	for (const path of generated.keys()) {
		if (refSet.has(path) || intended(path, 'generated')) continue;
		console.log(`ONLY IN GENERATED  ${path}`);
		unintended++;
	}
	console.log(
		`\n${referenceFiles.length} reference files, ${generated.size} generated files, ${unintended} unintended difference(s)`
	);
	for (const entry of INTENDED)
		console.log(`  intended: ${entry.side} only ${entry.path} - ${entry.reason}`);
}

if (scratchDir) rmSync(scratchDir, { recursive: true, force: true });
process.exit(unintended === 0 ? 0 : 1);
