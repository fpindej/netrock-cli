import { describe, it, expect, beforeAll } from 'vitest';
import { resolve } from 'node:path';
import { generateProject } from '../../src/engine/generator.js';
import { registerAllManifests } from '../../src/manifests/index.js';
import { getManifests } from '../../src/features/manifest.js';
import { createFsSource } from '../../src/engine/fs-source.js';
import { featureDefinitions } from '../../src/features/definitions.js';
import { presets } from '../../src/presets/index.js';
import { resolveFeatures } from '../../src/graph/resolver.js';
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
