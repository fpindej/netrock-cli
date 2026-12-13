import { describe, it, expect, beforeAll } from 'vitest';
import { resolve } from 'node:path';
import { generateProject } from '../../src/engine/generator.js';
import { registerAllManifests } from '../../src/manifests/index.js';
import { getManifests } from '../../src/features/manifest.js';
import { createFsSource } from '../../src/engine/fs-source.js';
import { featureDefinitions } from '../../src/features/definitions.js';
import { presets } from '../../src/presets/index.js';
import { resolveFeatures, getCascadeRemovals } from '../../src/graph/resolver.js';
import type { GeneratedProject, TemplateSource } from '../../src/engine/types.js';
import type { FeatureId } from '../../src/features/types.js';

/**
 * Generates every preset (with and without the frontend) and every optional
 * feature on top of core, and checks that nothing of the template machinery
 * leaks into the output: placeholders, the MyProject namespace, the upstream
 * template identity, feature markers or merge conflict markers.
 */

const templatesDir = resolve(__dirname, '../../../../templates');
let source: TemplateSource;

beforeAll(() => {
	registerAllManifests();
	source = createFsSource(templatesDir);
});

interface Combo {
	name: string;
	features: FeatureId[];
	options?: Map<FeatureId, Set<string>>;
}

function presetOptions(record?: Partial<Record<FeatureId, string[]>>) {
	if (!record) return undefined;
	const map = new Map<FeatureId, Set<string>>();
	for (const [key, values] of Object.entries(record)) {
		if (values) map.set(key as FeatureId, new Set(values));
	}
	return map;
}

const allOptions = new Map<FeatureId, Set<string>>();
for (const def of featureDefinitions) {
	if (def.options) allOptions.set(def.id, new Set(def.options.map((o) => o.id)));
}

const combos: Combo[] = [
	...presets.flatMap((preset) => {
		const options = presetOptions(preset.featureOptions);
		return [
			{ name: `preset ${preset.id}`, features: preset.features, options },
			{
				name: `preset ${preset.id} + frontend`,
				features: [...preset.features, 'frontend' as FeatureId],
				options
			}
		];
	}),
	...featureDefinitions
		.filter((f) => !f.required)
		.map((f) => ({ name: `core + ${f.id}`, features: ['core', f.id] as FeatureId[] })),
	{
		name: 'everything, every option',
		features: featureDefinitions.map((f) => f.id),
		options: allOptions
	}
];

/** Strings that only exist in the upstream template repository. */
const IDENTITY_MARKERS = ['fpindej/netrock', 'discord.gg/', 'pindej.cz'];

/** A feature marker anywhere in a line: the processor only strips well-formed ones. */
const FEATURE_MARKER_RE = /@feature\s+!?\S+|(?:\/\/|#|<!--|\/\*|\{\/\*)\s*@end\b/;

/** Git merge conflict markers left from a 3-way template sync. */
const CONFLICT_MARKER_RE = /^(?:<{7} |\|{7} |>{7} |={7}$)/;

/** The namespace placeholder in any spelling. */
const NAMESPACE_RE = /my[-_]?project/i;

describe.each(combos)('generated output: $name', ({ features, options }) => {
	let project: GeneratedProject | undefined;
	function generate(): GeneratedProject {
		project ??= generateProject(
			{
				projectName: 'IntegrityApp',
				features: resolveFeatures(new Set(features)),
				featureOptions: options
			},
			source
		);
		return project;
	}

	it('renders appsettings files as strict JSON', () => {
		const invalid = generate()
			.files.filter((f) => /(^|\/)appsettings(\.\w+)?\.json$/.test(f.path))
			.filter((f) => {
				try {
					JSON.parse(f.content);
					return false;
				} catch {
					return true;
				}
			})
			.map((f) => f.path);
		expect(invalid).toEqual([]);
	});

	it('leaves no {INIT_ placeholder', () => {
		const offenders = generate()
			.files.filter((f) => f.content.includes('{INIT_'))
			.map((f) => f.path);
		expect(offenders).toEqual([]);
	});

	it('leaves no MyProject namespace in paths or content', () => {
		const project = generate();
		const paths = [...project.files, ...project.binaryFiles]
			.map((f) => f.path)
			.filter((p) => NAMESPACE_RE.test(p));
		expect(paths).toEqual([]);

		const contents = project.files
			.filter((f) => NAMESPACE_RE.test(f.content))
			.map((f) => `${f.path}: ${firstMatchingLine(f.content, NAMESPACE_RE)}`);
		expect(contents).toEqual([]);
	});

	it('carries none of the upstream template identity', () => {
		const offenders = generate().files.flatMap((f) =>
			IDENTITY_MARKERS.filter((m) => f.content.includes(m)).map((m) => `${f.path}: ${m}`)
		);
		expect(offenders).toEqual([]);
	});

	it('leaves no feature marker', () => {
		const offenders = generate()
			.files.filter((f) => FEATURE_MARKER_RE.test(f.content))
			.map((f) => `${f.path}: ${firstMatchingLine(f.content, FEATURE_MARKER_RE)}`);
		expect(offenders).toEqual([]);
	});

	it('leaves no merge conflict marker', () => {
		const offenders = generate()
			.files.filter((f) => f.content.split('\n').some((l) => CONFLICT_MARKER_RE.test(l)))
			.map((f) => `${f.path}: ${firstMatchingLine(f.content, CONFLICT_MARKER_RE)}`);
		expect(offenders).toEqual([]);
	});

	it('emits setup.sh and setup.ps1', () => {
		const paths = generate().files.map((f) => f.path);
		expect(paths).toContain('setup.sh');
		expect(paths).toContain('setup.ps1');
	});
});

function firstMatchingLine(content: string, re: RegExp): string {
	return (content.split('\n').find((l) => re.test(l)) ?? '').trim().slice(0, 120);
}

/**
 * Template files that are deliberately not part of any manifest.
 * Every entry needs a reason; keep this list empty when possible.
 */
const UNREFERENCED_ALLOWLIST: { path: string; reason: string }[] = [];

describe('manifests and templates/ agree', () => {
	function manifestPaths(): Set<string> {
		const paths = new Set<string>();
		for (const manifest of getManifests().values()) {
			for (const entry of manifest.files) paths.add(entry.path);
		}
		return paths;
	}

	it('every template file is listed in a manifest', () => {
		const referenced = manifestPaths();
		const allowed = new Set(UNREFERENCED_ALLOWLIST.map((e) => e.path));
		const unreferenced = source
			.listFiles()
			.map((p) => p.split('\\').join('/'))
			.filter((p) => !referenced.has(p) && !allowed.has(p))
			.sort();
		expect(unreferenced).toEqual([]);
	});

	it('every manifest path exists in templates/', () => {
		const existing = new Set(source.listFiles().map((p) => p.split('\\').join('/')));
		const missing = [...manifestPaths()].filter((p) => !existing.has(p)).sort();
		expect(missing).toEqual([]);
	});

	it('every allowlisted path exists and is really unreferenced', () => {
		const referenced = manifestPaths();
		const existing = new Set(source.listFiles());
		for (const entry of UNREFERENCED_ALLOWLIST) {
			expect(existing.has(entry.path), entry.path).toBe(true);
			expect(referenced.has(entry.path), entry.path).toBe(false);
		}
	});

	it('every file with feature markers is templated', () => {
		// A path listed by several manifests is templated when any of them says so
		const templated = new Map<string, boolean>();
		for (const manifest of getManifests().values()) {
			for (const entry of manifest.files) {
				if (entry.binary) continue;
				templated.set(entry.path, (templated.get(entry.path) ?? false) || entry.templated);
			}
		}
		const untemplatedWithMarkers = [...templated]
			.filter(([path, isTemplated]) => {
				const content = source.getFile(path);
				return !isTemplated && content !== undefined && /@feature\s+!?\S+/.test(content);
			})
			.map(([path]) => path)
			.sort();
		expect(untemplatedWithMarkers).toEqual([]);
	});
});

/**
 * FILEMAP tells agents which files to update together, so in every combination
 * each backticked path or project type it names must exist in that render.
 * A name counts as project-owned when the all-features render ships it (a file
 * path, a file stem or an identifier in its source); it is missing when the
 * combination does not.
 */
describe('FILEMAP references', () => {
	/** Framework API and wire names that FILEMAP quotes but no project file declares. */
	const FRAMEWORK_NAMES = new Set(['HasComment', 'WithEnvironment', 'anchorRoleName']);
	const SOURCE_RE = /^(?:src|deploy|\.github)\//;

	interface Index {
		paths: string[];
		stems: Set<string>;
		words: Set<string>;
	}

	function render(features: FeatureId[]): GeneratedProject {
		return generateProject(
			{
				projectName: 'MyProject',
				features: resolveFeatures(new Set([...features, 'claude', 'claude-skills'] as FeatureId[])),
				featureOptions: allOptions
			},
			source
		);
	}

	function index(project: GeneratedProject): Index {
		const paths = [...project.files, ...project.binaryFiles].map((f) => f.path);
		const stems = new Set(paths.map((p) => (p.split('/').pop() ?? '').replace(/\..*$/, '')));
		const words = new Set<string>();
		for (const file of project.files) {
			if (!SOURCE_RE.test(file.path)) continue;
			for (const word of file.content.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []) words.add(word);
		}
		return { paths, stems, words };
	}

	function hasPath(idx: Index, ref: string): boolean {
		const path = ref.replace(/^\$lib\//, 'src/frontend/src/lib/').replace(/\/$/, '');
		return idx.paths.some(
			(p) =>
				p === path || p.startsWith(`${path}/`) || p.endsWith(`/${path}`) || p.includes(`/${path}/`)
		);
	}

	function missingReferences(content: string, full: Index, idx: Index): string[] {
		const missing = new Set<string>();
		for (const [lineIndex, line] of content.split('\n').entries()) {
			for (const match of line.matchAll(/`([^`]+)`/g)) {
				const code = match[1] ?? '';
				for (const part of code.split(/[\s,()]+/)) {
					const looksLikePath =
						/^[\w$.{}[\]()-]+(\/[\w$.{}[\]()*-]*)+$/.test(part) ||
						/\.(cs|ts|md|svelte|json|ya?ml|sh|ps1|csproj)$/.test(part);
					if (!looksLikePath || /[{*]/.test(part)) continue;
					if (hasPath(full, part) && !hasPath(idx, part)) missing.add(`${lineIndex + 1}: ${part}`);
				}
				for (const word of code.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []) {
					if (word.length < 6 || !/[A-Z]/.test(word) || FRAMEWORK_NAMES.has(word)) continue;
					const absent = full.stems.has(word)
						? !idx.stems.has(word)
						: full.words.has(word) && !idx.words.has(word);
					if (absent) missing.add(`${lineIndex + 1}: ${word}`);
				}
			}
		}
		return [...missing];
	}

	const everything = featureDefinitions.map((f) => f.id);
	const optionalIds = featureDefinitions.filter((f) => !f.required).map((f) => f.id);
	const matrix: Combo[] = [
		...presets.flatMap((preset) => [
			{ name: `preset ${preset.id}`, features: preset.features },
			{
				name: `preset ${preset.id} + frontend`,
				features: [...preset.features, 'frontend' as FeatureId]
			}
		]),
		...optionalIds.map((id) => ({ name: `core + ${id}`, features: ['core', id] as FeatureId[] })),
		...optionalIds.map((id) => {
			const removed = new Set([id, ...getCascadeRemovals(id, new Set(everything))]);
			return {
				name: `everything minus ${id}`,
				features: everything.filter((f) => !removed.has(f))
			};
		}),
		{ name: 'auth + jobs', features: ['core', 'auth', 'jobs'] },
		{ name: 'auth + audit', features: ['core', 'auth', 'audit'] },
		{ name: 'jobs + audit', features: ['core', 'jobs', 'audit'] },
		{ name: 'jobs + frontend', features: ['core', 'jobs', 'frontend'] },
		{ name: 'audit + frontend', features: ['core', 'audit', 'frontend'] },
		{ name: 'auth + frontend', features: ['core', 'auth', 'frontend'] }
	];

	let full: Index;
	beforeAll(() => {
		full = index(render(everything));
	});

	it.each(matrix)('$name names only what it ships', ({ features }) => {
		const project = render(features);
		const filemap = project.files.find((f) => f.path === 'FILEMAP.md');
		expect(filemap).toBeDefined();
		expect(missingReferences(filemap?.content ?? '', full, index(project))).toEqual([]);
	});
});
