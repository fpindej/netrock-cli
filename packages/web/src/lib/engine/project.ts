import {
	generateProject,
	registerAllManifests,
	resolveFeatures,
	type FeatureId,
	type GeneratedProject,
	type Superuser,
	type TemplateSource
} from '@netrock/core';
import { strToU8, zip, type Zippable } from 'fflate';
import type { PlainConfig, TemplatePayload } from './protocol.ts';

registerAllManifests();

/** Unix regular file with mode 0755, in the high 16 bits of the ZIP external attributes. */
const EXECUTABLE_ATTRS = 0o100755 << 16;

/** "Made by" Unix, so unzip honours the mode bits. */
const UNIX_OS = 3;

/**
 * Measured deflate ratio for text templates at level 6 (about 0.27 across
 * presets), used to estimate the ZIP size without compressing.
 */
const TEXT_RATIO = 0.3;

/** Per-entry ZIP overhead (local header + central directory) plus the path, twice. */
const ENTRY_OVERHEAD = 76;

/** Builds a TemplateSource over the templates JSON and the binary pack. */
export function createPayloadSource(payload: TemplatePayload, bin: Uint8Array): TemplateSource {
	return {
		getFile: (path) => payload.text[path],
		getBinaryFile(path) {
			const range = payload.bin[path];
			return range ? bin.subarray(range[0], range[0] + range[1]) : undefined;
		},
		listFiles: () => [...Object.keys(payload.text), ...Object.keys(payload.bin)]
	};
}

/** Generates a project from plain configuration. */
export function buildProject(
	source: TemplateSource,
	config: PlainConfig,
	superuser?: Superuser
): GeneratedProject {
	const options = new Map<FeatureId, Set<string>>();
	for (const [id, selected] of Object.entries(config.options)) {
		if (selected) options.set(id as FeatureId, new Set(selected));
	}
	return generateProject(
		{
			projectName: config.name,
			features: resolveFeatures(new Set(config.features)),
			featureOptions: options,
			basePort: config.basePort,
			superuser
		},
		source
	);
}

/** One file of a generated project with its encoded bytes. */
export interface ProjectEntry {
	path: string;
	data: Uint8Array;
	binary: boolean;
}

/** All files of a project as bytes, sorted by path. */
export function projectEntries(project: GeneratedProject): ProjectEntry[] {
	const entries: ProjectEntry[] = [
		...project.files.map((f) => ({ path: f.path, data: strToU8(f.content), binary: false })),
		...project.binaryFiles.map((f) => ({ path: f.path, data: f.data, binary: true }))
	];
	return entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/** Estimates the ZIP size: deflated text, stored-size binaries, per-entry headers. */
export function estimateZipBytes(entries: ProjectEntry[], root: string): number {
	let total = 22;
	for (const entry of entries) {
		const size = entry.binary ? entry.data.length : Math.ceil(entry.data.length * TEXT_RATIO);
		total += size + ENTRY_OVERHEAD + 2 * (root.length + 1 + entry.path.length);
	}
	return total;
}

/** Paths added and removed between two list results. */
export interface PathDiff {
	added: string[];
	removed: string[];
}

/**
 * Tracks the previous file list and reports what changed. Output paths embed
 * the project name, so a rename (including an invalid name falling back to the
 * default) resets the baseline instead of reporting every file as changed.
 */
export function createPathDiffer(): (project: string, paths: readonly string[]) => PathDiff {
	let previous: { project: string; paths: Set<string> } | null = null;
	return (project, paths) => {
		const before = previous;
		const next = new Set(paths);
		previous = { project, paths: next };
		if (!before || before.project !== project) return { added: [], removed: [] };
		return {
			added: paths.filter((p) => !before.paths.has(p)),
			removed: [...before.paths].filter((p) => !next.has(p))
		};
	};
}

/**
 * Zips a project under one root folder (`{root}/...`) at deflate level 6.
 * Shell scripts get Unix mode 0755 so `./setup.sh` runs straight after `unzip`.
 */
export function zipProject(entries: ProjectEntry[], root: string): Promise<Uint8Array> {
	const files: Zippable = {};
	for (const entry of entries) {
		files[`${root}/${entry.path}`] = entry.path.endsWith('.sh')
			? [entry.data, { attrs: EXECUTABLE_ATTRS, os: UNIX_OS }]
			: entry.data;
	}
	return new Promise((resolve, reject) => {
		zip(files, { level: 6 }, (error, data) => (error ? reject(error) : resolve(data)));
	});
}
