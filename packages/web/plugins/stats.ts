import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import {
	featureDefinitions,
	generateProject,
	getCascadeRemovals,
	presets,
	registerAllManifests,
	resolveFeatures,
	NETROCK_VERSION,
	type FeatureId,
	type TemplateSource
} from '@netrock/core';
import { createFsSource } from '@netrock/core/node';
import type { Plugin } from 'vite';
import { capabilityProofs, featureProofs } from '../src/lib/content/proofs.ts';

export type PresetId = 'minimal' | 'standard' | 'full';

/** File counts with and without the SvelteKit frontend. */
export interface FileCounts {
	api: number;
	frontend: number;
}

/** Password rules of the generated project's Identity options. */
export interface PasswordRules {
	requiredLength: number;
	requireDigit: boolean;
	requireLowercase: boolean;
	requireUppercase: boolean;
	requireNonAlphanumeric: boolean;
}

/** Facts computed at build time and exposed as `virtual:stats`. */
export interface SiteStats {
	/** Web package version, e.g. `0.11.0`. */
	siteVersion: string;
	/** NETrock release the templates track, e.g. `1.6.1`. */
	netrockVersion: string;
	/** Number of feature definitions (frontend included). */
	featureCount: number;
	/** Exact file counts per preset. */
	presetFiles: Record<PresetId, FileCounts>;
	/**
	 * File delta per feature against Standard. For a feature outside Standard:
	 * files(Standard + feature) - files(Standard). For a feature in Standard:
	 * files(Standard) - files(Standard without the feature and its dependents).
	 * Always positive or zero; required features are 0.
	 */
	featureDelta: Record<FeatureId, FileCounts>;
	/** Agents, skills and rules files shipped with Full + frontend. */
	agentsCount: number;
	skillsCount: number;
	rulesCount: number;
	/** Plan step titles printed by `setup.sh`, in order. */
	setupSteps: string[];
	passwordRules: PasswordRules;
}

const SETUP_STEP_IDS = [
	'baseline',
	'tools',
	'restore',
	'build',
	'migration',
	'tests',
	'cleanup',
	'commit'
];

const IDENTITY_OPTIONS =
	'src/backend/MyProject.Infrastructure/Features/Authentication/Extensions/ServiceCollectionExtensions.cs';

function fail(message: string): never {
	throw new Error(`[netrock-stats] ${message}`);
}

/** Reads plan step titles from `step_title()` in setup.sh; the default branch wins. */
export function parseSetupSteps(script: string): string[] {
	const body = script.match(/^step_title\(\) \{\n([\s\S]*?)\n\}/m)?.[1];
	if (!body) fail('step_title() not found in templates/setup.sh');
	const arms = body
		.split(';;')
		.map((chunk) => {
			const id = chunk.match(/(\w+)\)/)?.[1];
			const titles = [...chunk.matchAll(/STEP_TITLE='([^']+)'/g)].map((m) => m[1] ?? '');
			return { id, title: titles[titles.length - 1] };
		})
		.filter((arm) => arm.id && arm.title);
	const ids = arms.map((a) => a.id);
	if (ids.join(',') !== SETUP_STEP_IDS.join(',')) {
		fail(`setup.sh steps changed: expected ${SETUP_STEP_IDS.join(', ')}, got ${ids.join(', ')}`);
	}
	return arms.map((a) => a.title as string);
}

/** Reads the Identity password options. */
export function parsePasswordRules(source: string): PasswordRules {
	const flag = (name: string) => {
		const value = source.match(new RegExp(`opt\\.Password\\.${name}\\s*=\\s*(true|false);`))?.[1];
		if (!value) fail(`opt.Password.${name} not found in ${IDENTITY_OPTIONS}`);
		return value === 'true';
	};
	const length = source.match(/opt\.Password\.RequiredLength\s*=\s*(\d+);/)?.[1];
	if (!length) fail(`opt.Password.RequiredLength not found in ${IDENTITY_OPTIONS}`);
	return {
		requiredLength: Number(length),
		requireDigit: flag('RequireDigit'),
		requireLowercase: flag('RequireLowercase'),
		requireUppercase: flag('RequireUppercase'),
		requireNonAlphanumeric: flag('RequireNonAlphanumeric')
	};
}

/** Throws when any proof path is missing from templates/. */
function validateProofs(templatesDir: string): void {
	const paths = [...Object.values(capabilityProofs), ...Object.values(featureProofs)].flat();
	const missing = paths.filter((path) => {
		const full = resolve(templatesDir, path);
		if (!existsSync(full)) return true;
		return path.endsWith('/') !== statSync(full).isDirectory();
	});
	if (missing.length > 0) fail(`proof paths missing from templates/: ${missing.join(', ')}`);
}

function computeStats(templatesDir: string, siteVersion: string): SiteStats {
	registerAllManifests();
	const source: TemplateSource = createFsSource(templatesDir);

	const generate = (features: Set<FeatureId>, options?: Map<FeatureId, Set<string>>) =>
		generateProject({ projectName: 'MyApp', features, featureOptions: options }, source);
	const count = (features: Iterable<FeatureId>, frontend: boolean) => {
		const set = new Set<FeatureId>(features);
		if (frontend) set.add('frontend');
		return generate(resolveFeatures(set)).summary.totalFiles;
	};
	const counts = (features: Iterable<FeatureId>): FileCounts => ({
		api: count(features, false),
		frontend: count(features, true)
	});

	const presetFiles = {} as Record<PresetId, FileCounts>;
	for (const preset of presets) {
		const options = new Map<FeatureId, Set<string>>(
			Object.entries(preset.featureOptions ?? {}).map(([id, opts]) => [
				id as FeatureId,
				new Set(opts)
			])
		);
		const resolved = resolveFeatures(new Set(preset.features));
		presetFiles[preset.id as PresetId] = {
			api: generate(resolved, options).summary.totalFiles,
			frontend: generate(resolveFeatures(new Set([...resolved, 'frontend'])), options).summary
				.totalFiles
		};
	}

	const standardPreset = presets.find((p) => p.id === 'standard') ?? fail('no standard preset');
	const standard = resolveFeatures(new Set(standardPreset.features));
	const featureDelta = {} as Record<FeatureId, FileCounts>;
	for (const feature of featureDefinitions) {
		const id = feature.id;
		if (feature.required) {
			featureDelta[id] = { api: 0, frontend: 0 };
		} else if (id === 'frontend') {
			const delta = presetFiles.standard.frontend - presetFiles.standard.api;
			featureDelta[id] = { api: delta, frontend: delta };
		} else if (standard.has(id)) {
			const removed = getCascadeRemovals(id, standard);
			const without = [...standard].filter((f) => f !== id && !removed.has(f));
			const reduced = counts(without);
			featureDelta[id] = {
				api: presetFiles.standard.api - reduced.api,
				frontend: presetFiles.standard.frontend - reduced.frontend
			};
		} else {
			const added = counts([...standard, id]);
			featureDelta[id] = {
				api: added.api - presetFiles.standard.api,
				frontend: added.frontend - presetFiles.standard.frontend
			};
		}
	}

	const fullPreset = presets.find((p) => p.id === 'full') ?? fail('no full preset');
	const full = generate(resolveFeatures(new Set([...fullPreset.features, 'frontend'])));
	const fullPaths = [...full.files, ...full.binaryFiles].map((f) => f.path);
	const countMatching = (re: RegExp) => fullPaths.filter((p) => re.test(p)).length;
	const agentsCount = countMatching(/^\.claude\/agents\/[^/]+\.md$/);
	const skillsCount = countMatching(/^\.claude\/skills\/[^/]+\/SKILL\.md$/);
	const rulesCount = countMatching(/^\.claude\/rules\/[^/]+\.md$/);
	if (agentsCount === 0 || skillsCount === 0 || rulesCount === 0) {
		fail('no Claude Code agents, skills or rules found in the Full project');
	}

	const setupSteps = parseSetupSteps(readFileSync(resolve(templatesDir, 'setup.sh'), 'utf-8'));
	const passwordRules = parsePasswordRules(
		readFileSync(resolve(templatesDir, IDENTITY_OPTIONS), 'utf-8')
	);

	validateProofs(templatesDir);

	return {
		siteVersion,
		netrockVersion: NETROCK_VERSION,
		featureCount: featureDefinitions.length,
		presetFiles,
		featureDelta,
		agentsCount,
		skillsCount,
		rulesCount,
		setupSteps,
		passwordRules
	};
}

/**
 * Exposes build-time facts as `virtual:stats` (`export const stats: SiteStats`).
 * Fails the build when setup.sh, the Identity options or a proof path no longer match.
 */
export function netrockStats(options: { templatesDir: string; siteVersion: string }): Plugin {
	const virtualId = 'virtual:stats';
	const resolvedId = '\0' + virtualId;
	let cached: string | undefined;

	return {
		name: 'netrock-stats',
		resolveId(id) {
			if (id === virtualId) return resolvedId;
		},
		load(id) {
			if (id !== resolvedId) return;
			cached ??= `export const stats = ${JSON.stringify(
				computeStats(options.templatesDir, options.siteVersion)
			)};`;
			return cached;
		}
	};
}
