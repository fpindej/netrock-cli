import { describe, it, expect, beforeAll } from 'vitest';
import { posix, resolve } from 'node:path';
import { generateProject } from '../../src/engine/generator.js';
import { registerAllManifests } from '../../src/manifests/index.js';
import { createFsSource } from '../../src/engine/fs-source.js';
import { featureDefinitions } from '../../src/features/definitions.js';
import { presets } from '../../src/presets/index.js';
import { resolveFeatures, getCascadeRemovals } from '../../src/graph/resolver.js';
import type { GeneratedProject, TemplateSource } from '../../src/engine/types.js';
import type { FeatureId } from '../../src/features/types.js';

/**
 * The generated docs and Claude Code files tell people and agents which files,
 * skills and agents to use, so in every combination each project path, skill,
 * agent and project type they name must exist in that render.
 *
 * The all-features render is the reference: it is byte-identical to upstream
 * netrock, so a name counts as project-owned when that render ships it (a file
 * path, a file stem, a C# type or TS export declared in its source, a skill or
 * an agent), and it is missing when the combination under test does not ship it.
 */

const templatesDir = resolve(__dirname, '../../../../templates');
let source: TemplateSource;

beforeAll(() => {
	registerAllManifests();
	source = createFsSource(templatesDir);
});

/**
 * Names quoted in backticks that a project file declares in the all-features
 * render but that refer to framework APIs or wire formats, not to that file.
 */
const FRAMEWORK_NAMES = new Map<string, string>([
	['ProblemDetails', 'the ASP.NET Core type and RFC 9457 body; the frontend declares a TS twin']
]);

/**
 * Paths the all-features render ships that a doc may name in a combination
 * without them, because the text is about the path itself rather than its file.
 */
const PATH_ALLOWLIST = new Map<string, string>([
	['pnpm-lock.yaml', 'the settings.json Write/Edit deny rules ship in every combination'],
	['src/backend/MyProject.WebApi/Routing/', 'new-endpoint tells the reader to create it']
]);

/** Files whose content is checked: the docs, the Claude Code setup and its workflows. */
const DOC_RE =
	/^(?:(?:README|CONTRIBUTING|SECURITY|CLAUDE|FILEMAP)\.md|docs\/.+\.md|\.claude\/.+\.md|\.claude\/workflows\/[^/]+\.js)$/;

/** Files whose identifiers count as project-owned names. */
const SOURCE_RE = /^(?:src|deploy|\.github)\//;

/** A C# type declaration; its name is a project type. */
const CS_DECLARATION_RE = /\b(?:class|interface|record|struct|enum)\s+([A-Za-z_]\w*)/g;

/** A TypeScript export; its name is a project module member. */
const TS_DECLARATION_RE =
	/\bexport\s+(?:async\s+)?(?:function|const|let|class|interface|type|enum)\s+([A-Za-z_]\w*)/g;

const PATH_EXT_RE = /\.(cs|ts|js|mjs|md|svelte|json|ya?ml|sh|ps1|csproj|props|http)$/;

interface Index {
	paths: string[];
	stems: Set<string>;
	words: Set<string>;
	skills: Set<string>;
	agents: Set<string>;
}

const allOptions = new Map<FeatureId, Set<string>>();
for (const def of featureDefinitions) {
	if (def.options) allOptions.set(def.id, new Set(def.options.map((o) => o.id)));
}

function render(features: FeatureId[]): GeneratedProject {
	return generateProject(
		{
			projectName: 'MyProject',
			features: resolveFeatures(new Set(features)),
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
		const declaration = file.path.endsWith('.cs')
			? CS_DECLARATION_RE
			: /\.(ts|svelte)$/.test(file.path)
				? TS_DECLARATION_RE
				: undefined;
		if (!declaration) continue;
		for (const match of file.content.matchAll(declaration)) {
			const name = match[1] ?? '';
			words.add(name);
			if (name.endsWith('Attribute')) words.add(name.slice(0, -'Attribute'.length));
		}
	}
	const skills = new Set<string>();
	const agents = new Set<string>();
	for (const path of paths) {
		const skill = /^\.claude\/skills\/([^/]+)\/SKILL\.md$/.exec(path)?.[1];
		if (skill) skills.add(skill);
		const agent = /^\.claude\/agents\/([^/]+)\.md$/.exec(path)?.[1];
		if (agent) agents.add(agent);
	}
	return { paths, stems, words, skills, agents };
}

function hasPath(idx: Index, ref: string): boolean {
	const path = ref.replace(/^\$lib\//, 'src/frontend/src/lib/').replace(/\/$/, '');
	return idx.paths.some(
		(p) =>
			p === path || p.startsWith(`${path}/`) || p.endsWith(`/${path}`) || p.includes(`/${path}/`)
	);
}

function looksLikePath(part: string): boolean {
	if (/[{}*<>]/.test(part) || /^https?:/.test(part)) return false;
	return /^[\w$.[\]()-]+(\/[\w$.[\]()-]*)+$/.test(part) || PATH_EXT_RE.test(part);
}

/** Splits a code span or code line into candidate path tokens. */
function pathTokens(code: string): string[] {
	return code
		.split(/[\s,()"'`;=|]+/)
		.map((t) => t.replace(/^\$\{\w+\}\//, '').replace(/[:.]+$/, ''))
		.filter(looksLikePath);
}

function escapeRe(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function missingReferences(file: { path: string; content: string }, full: Index, idx: Index) {
	const missing = new Set<string>();
	const isJs = file.path.endsWith('.js');
	const dir = posix.dirname(file.path);

	function checkPath(line: number, ref: string) {
		if (PATH_ALLOWLIST.has(ref)) return;
		if (hasPath(full, ref) && !hasPath(idx, ref)) missing.add(`${line}: ${ref}`);
	}

	function checkWord(line: number, word: string) {
		if (word.length < 6 || !/[A-Z]/.test(word) || FRAMEWORK_NAMES.has(word)) return;
		const absent = full.stems.has(word)
			? !idx.stems.has(word)
			: full.words.has(word) && !idx.words.has(word);
		if (absent) missing.add(`${line}: ${word}`);
	}

	function checkNames(line: number, text: string) {
		for (const skill of full.skills) {
			if (idx.skills.has(skill)) continue;
			const name = escapeRe(skill);
			// A slash command, a skills/ path segment, or a bare hyphenated skill name
			const re = skill.includes('-')
				? new RegExp(`(?<![\\w-])${name}(?![\\w-])`)
				: new RegExp(`(?<![\\w./-])/${name}(?![\\w-])`);
			if (re.test(text)) missing.add(`${line}: skill ${skill}`);
		}
		for (const agent of full.agents) {
			if (idx.agents.has(agent)) continue;
			const re = agent.includes('-')
				? new RegExp(`(?<![\\w-])${escapeRe(agent)}(?![\\w-])`)
				: new RegExp(`\`${escapeRe(agent)}\``);
			if (re.test(text)) missing.add(`${line}: agent ${agent}`);
		}
	}

	let fenced = false;
	for (const [i, line] of file.content.split('\n').entries()) {
		const n = i + 1;
		checkNames(n, line);
		if (isJs) {
			for (const ref of pathTokens(line)) checkPath(n, ref);
			continue;
		}
		if (/^\s*(```|~~~)/.test(line)) {
			fenced = !fenced;
			continue;
		}
		if (fenced) {
			for (const ref of pathTokens(line)) checkPath(n, ref);
			continue;
		}
		for (const match of line.matchAll(/`([^`]+)`/g)) {
			const code = match[1] ?? '';
			for (const ref of pathTokens(code)) checkPath(n, ref);
			// Whole identifiers only: not the parts of `Permissions-Policy` or `X.Y` member chains
			for (const word of code.match(/(?<![\w.-])[A-Za-z_]\w*(?![\w-])/g) ?? []) checkWord(n, word);
		}
		for (const match of line.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
			const target = match[1] ?? '';
			if (/^[a-z]+:/.test(target)) continue;
			checkPath(n, posix.normalize(posix.join(dir, target)));
		}
	}
	return [...missing];
}

const everything = featureDefinitions.map((f) => f.id);
const optionalIds = featureDefinitions.filter((f) => !f.required).map((f) => f.id);

interface Combo {
	name: string;
	features: FeatureId[];
}

const base: Combo[] = [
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
		return { name: `everything minus ${id}`, features: everything.filter((f) => !removed.has(f)) };
	}),
	{ name: 'auth + jobs', features: ['core', 'auth', 'jobs'] },
	{ name: 'auth + audit', features: ['core', 'auth', 'audit'] },
	{ name: 'jobs + audit', features: ['core', 'jobs', 'audit'] },
	{ name: 'jobs + frontend', features: ['core', 'jobs', 'frontend'] },
	{ name: 'audit + frontend', features: ['core', 'audit', 'frontend'] },
	{ name: 'auth + frontend', features: ['core', 'auth', 'frontend'] }
];

// Each combination as given, with the Claude Code setup, and with its skills
const matrix: Combo[] = [];
const seen = new Set<string>();
for (const combo of base) {
	for (const [suffix, extra] of [
		['', []],
		[' + claude', ['claude']],
		[' + claude-skills', ['claude-skills']]
	] as const) {
		const features = [...combo.features, ...extra] as FeatureId[];
		const key = [...resolveFeatures(new Set(features))].sort().join(',');
		if (seen.has(key)) continue;
		seen.add(key);
		matrix.push({ name: `${combo.name}${suffix}`, features });
	}
}

describe('doc and Claude file references', () => {
	let full: Index;
	beforeAll(() => {
		full = index(render(everything));
	});

	it('every allowlisted framework name is declared by a project file', () => {
		const undeclared = [...FRAMEWORK_NAMES.keys()].filter((name) => !full.words.has(name));
		expect(undeclared).toEqual([]);
	});

	it('every allowlisted path is shipped by the all-features render', () => {
		const unshipped = [...PATH_ALLOWLIST.keys()].filter((path) => !hasPath(full, path));
		expect(unshipped).toEqual([]);
	});

	it.each(matrix)('$name names only what it ships', ({ features }) => {
		const project = render(features);
		const idx = index(project);
		const missing = project.files
			.filter((f) => DOC_RE.test(f.path))
			.flatMap((f) => missingReferences(f, full, idx).map((m) => `${f.path}:${m}`));
		expect(missing).toEqual([]);
	});
});
