import {
	DEFAULT_BASE_PORT,
	DEFAULT_SUPERUSER,
	featureDefinitions,
	getCascadeRemovals,
	presets,
	resolveFeatures,
	type Feature,
	type FeatureId,
	type Superuser
} from '@netrock/core';
import type { PlainConfig, ZipConfig } from './engine/protocol.ts';

/**
 * Pure generator configuration model shared by the config state and the URL
 * codec. No runes, no browser APIs.
 */

export type PresetId = 'minimal' | 'standard' | 'full';

export const DEFAULT_NAME = 'my-app';
export const DEFAULT_PRESET: PresetId = 'standard';

/** A complete generator configuration. */
export interface Config {
	/** Raw name input. */
	name: string;
	basePort: number;
	/** SvelteKit frontend on or off; independent of the backend selection. */
	frontend: boolean;
	/**
	 * Backend features the user picked, plus required ones. Never `frontend`.
	 * Dependencies are not stored: they resolve automatically ("auto-included").
	 */
	selected: FeatureId[];
	/** Selected option ids per feature; a missing entry means the feature's defaults. */
	options: Map<FeatureId, Set<string>>;
	/** Dev superuser. Never serialized to the URL or storage. */
	superuser: Superuser;
}

const definitionById = new Map<FeatureId, Feature>(featureDefinitions.map((f) => [f.id, f]));

/** Feature definition by id. */
export function getFeature(id: FeatureId): Feature | undefined {
	return definitionById.get(id);
}

/** Every valid feature id. */
export const FEATURE_IDS: ReadonlySet<string> = new Set(featureDefinitions.map((f) => f.id));

/** Ids of features that are always included. */
export const REQUIRED_IDS: FeatureId[] = featureDefinitions
	.filter((f) => f.required)
	.map((f) => f.id);

/** Default option ids of a feature (empty for features without options). */
export function defaultOptions(id: FeatureId): Set<string> {
	return new Set(
		getFeature(id)
			?.options?.filter((o) => o.defaultEnabled)
			.map((o) => o.id) ?? []
	);
}

/** The options in effect for a feature: explicit selection or defaults. */
export function effectiveOptions(config: Pick<Config, 'options'>, id: FeatureId): Set<string> {
	return config.options.get(id) ?? defaultOptions(id);
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
	return a.size === b.size && [...a].every((x) => b.has(x));
}

/** Keeps `selected` in definition order, unique, with required features first. */
export function normalizeSelected(ids: Iterable<FeatureId>): FeatureId[] {
	const set = new Set<FeatureId>([...REQUIRED_IDS, ...ids]);
	set.delete('frontend');
	return featureDefinitions.map((f) => f.id).filter((id) => set.has(id));
}

/** Resolved backend feature set (dependencies included, frontend excluded). */
export function resolveBackend(selected: Iterable<FeatureId>): Set<FeatureId> {
	const resolved = resolveFeatures(new Set(selected));
	resolved.delete('frontend');
	return resolved;
}

/** Resolved feature set including `frontend` when it is on. */
export function resolveAll(config: Pick<Config, 'selected' | 'frontend'>): Set<FeatureId> {
	const ids = new Set<FeatureId>(config.selected);
	if (config.frontend) ids.add('frontend');
	return resolveFeatures(ids);
}

/** Selection and options of a preset. */
export function presetSelection(id: PresetId): Pick<Config, 'selected' | 'options'> {
	const preset = presets.find((p) => p.id === id);
	if (!preset) throw new Error(`Unknown preset: ${id}`);
	const options = new Map<FeatureId, Set<string>>();
	for (const [featureId, opts] of Object.entries(preset.featureOptions ?? {})) {
		if (opts) options.set(featureId as FeatureId, new Set(opts));
	}
	return { selected: normalizeSelected(preset.features), options };
}

/** True when `id` names a preset. */
export function isPresetId(id: string): id is PresetId {
	return presets.some((p) => p.id === id);
}

/** The preset whose resolved backend set and options match, or null. */
export function matchPreset(config: Pick<Config, 'selected' | 'options'>): PresetId | null {
	const resolved = resolveBackend(config.selected);
	for (const preset of presets) {
		const target = presetSelection(preset.id as PresetId);
		const targetResolved = resolveBackend(target.selected);
		if (!sameSet(resolved, targetResolved)) continue;
		const optionsMatch = [...resolved].every((id) =>
			sameSet(effectiveOptions(config, id), effectiveOptions(target, id))
		);
		if (optionsMatch) return preset.id as PresetId;
	}
	return null;
}

/** The configuration of a bare URL: Standard, API + SvelteKit, my-app, port 13000. */
export function defaultConfig(): Config {
	return {
		name: DEFAULT_NAME,
		basePort: DEFAULT_BASE_PORT,
		frontend: true,
		...presetSelection(DEFAULT_PRESET),
		superuser: { ...DEFAULT_SUPERUSER }
	};
}

/** True when options differ from the feature's defaults. */
export function optionsDiffer(config: Pick<Config, 'options'>, id: FeatureId): boolean {
	return !sameSet(effectiveOptions(config, id), defaultOptions(id));
}

/** True when the config encodes to a bare URL (the superuser is not part of the URL). */
export function isDefaultConfig(config: Config): boolean {
	return (
		config.name === DEFAULT_NAME &&
		config.basePort === DEFAULT_BASE_PORT &&
		config.frontend &&
		matchPreset(config) === DEFAULT_PRESET &&
		[...resolveBackend(config.selected)].every((id) => !optionsDiffer(config, id))
	);
}

/** The configuration as plain data for the worker (no superuser). */
export function toPlainConfig(config: Config): PlainConfig {
	const resolved = resolveAll(config);
	const options: PlainConfig['options'] = {};
	for (const id of resolved) {
		if (getFeature(id)?.options) options[id] = [...effectiveOptions(config, id)];
	}
	return {
		name: config.name.trim(),
		basePort: config.basePort,
		features: [...resolved],
		options
	};
}

/** The configuration for the `zip` message, the only one that carries the superuser. */
export function toZipConfig(config: Config): ZipConfig {
	return { ...toPlainConfig(config), superuser: { ...config.superuser } };
}

/** File counts with and without the SvelteKit frontend. */
export interface FileCounts {
	api: number;
	frontend: number;
}

/** The build-time counts the estimate needs (a subset of `virtual:stats`). */
export interface EstimateInput {
	presetFiles: Record<PresetId, FileCounts>;
	featureDelta: Record<FeatureId, FileCounts>;
}

/**
 * Splits each feature's delta against Standard into the files it adds on its
 * own. A delta includes the feature's dependents (inside Standard) or its
 * dependencies (outside Standard), so summing raw deltas double-counts.
 */
export function ownDeltas(
	featureDelta: Record<FeatureId, FileCounts>
): Record<FeatureId, FileCounts> {
	const standard = resolveBackend(presetSelection('standard').selected);
	const own = new Map<FeatureId, FileCounts>();
	const compute = (id: FeatureId): FileCounts => {
		const cached = own.get(id);
		if (cached) return cached;
		const related = standard.has(id)
			? [...getCascadeRemovals(id, standard)]
			: [...resolveBackend([...standard, id])].filter((f) => f !== id && !standard.has(f));
		const result = { ...featureDelta[id] };
		for (const other of related) {
			const counts = compute(other);
			result.api -= counts.api;
			result.frontend -= counts.frontend;
		}
		own.set(id, result);
		return result;
	};
	return Object.fromEntries(featureDefinitions.map((f) => [f.id, compute(f.id)])) as Record<
		FeatureId,
		FileCounts
	>;
}

/**
 * Estimates the file count of a resolved backend set from build-time counts:
 * Standard, plus the own files of added features, minus those of removed ones.
 * Exact for presets.
 */
export function estimateFiles(
	resolved: ReadonlySet<FeatureId>,
	frontend: boolean,
	input: EstimateInput,
	own: Record<FeatureId, FileCounts> = ownDeltas(input.featureDelta)
): number {
	const variant = frontend ? 'frontend' : 'api';
	const standard = resolveBackend(presetSelection('standard').selected);
	let files = input.presetFiles.standard[variant];
	for (const id of resolved) if (!standard.has(id)) files += own[id][variant];
	for (const id of standard) if (!resolved.has(id)) files -= own[id][variant];
	return files;
}
