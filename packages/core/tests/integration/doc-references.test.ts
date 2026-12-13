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
 * path, a file stem, a C# type, TS export or configuration name in its source,
 * any identifier for FILEMAP, a skill or an agent), and it is missing when the
 * combination under test does not ship it.
 */

const templatesDir = resolve(__dirname, '../../../../templates');
let source: TemplateSource;

beforeAll(() => {
	registerAllManifests();
	source = createFsSource(templatesDir);
});

/**
 * Names quoted in backticks that the all-features source contains but that refer
 * to framework APIs, wire fields or environment variables the project does not own.
 */
const FRAMEWORK_NAMES = new Map<string, string>([
	['ProblemDetails', 'the ASP.NET Core type and RFC 9457 body; the frontend declares a TS twin'],
	['WithEnvironment', 'Aspire API; FILEMAP names it for the AppHost wiring in every combination'],
	['anchorRoleName', 'wire field of the role placement endpoints, also a C# parameter with admin'],
	['ORIGIN', 'adapter-node environment variable, read by SvelteKit; only auth tests name it']
]);

/**
 * Paths the all-features render ships that a doc may name in a combination
 * without them, because the text is about the path itself rather than its file.
 */
const PATH_ALLOWLIST = new Map<string, string>([
	['pnpm-lock.yaml', 'the settings.json Write/Edit deny rules ship in every combination'],
	['src/backend/MyProject.WebApi/Routing/', 'new-endpoint tells the reader to create it'],
	['src/backend/MyProject.Application/Features/', 'where a new feature goes; core ships none'],
	['src/backend/MyProject.Infrastructure/Features/', 'where a new feature goes; core ships none'],
	['Infrastructure/Features/', 'where a new feature goes; core ships none'],
	['Dtos/', 'where a new feature puts its DTOs; core ships none']
]);

/** Files whose content is checked: the docs, the Claude Code setup and its workflows. */
const DOC_RE =
	/^(?:(?:README|CONTRIBUTING|SECURITY|CLAUDE|FILEMAP)\.md|docs\/.+\.md|\.claude\/.+\.md|\.claude\/workflows\/[^/]+\.js)$/;

/** Files whose identifiers count as project-owned names. */
const SOURCE_RE = /^(?:src|deploy|\.github)\//;

/** A C# type declaration; its name is a project type. */
const CS_DECLARATION_RE = /\b(?:class|interface|record|struct|enum)\s+([A-Za-z_]\w*)/g;

/** An environment variable (`TURNSTILE_SITE_KEY`, `ORIGIN`) or `Section__Key` override. */
const CONFIG_NAME_RE = /\b(?:[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+|[A-Z]{6,}|[A-Z]\w*(?:__[A-Z]\w*)+)\b/g;

/** A TypeScript export; its name is a project module member. */
const TS_DECLARATION_RE =
	/\bexport\s+(?:async\s+)?(?:function|const|let|class|interface|type|enum)\s+([A-Za-z_]\w*)/g;

const PATH_EXT_RE = /\.(cs|ts|js|mjs|md|svelte|json|ya?ml|sh|ps1|csproj|props|http)$/;

interface Index {
	paths: string[];
	stems: Set<string>;
	/** Types, exports and configuration names the project declares. */
	declared: Set<string>;
	/** Every identifier in the project source, declared or merely used. */
	identifiers: Set<string>;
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
	const declared = new Set<string>();
	const identifiers = new Set<string>();
	for (const file of project.files) {
		if (!SOURCE_RE.test(file.path)) continue;
		for (const word of file.content.match(/[A-Za-z_]\w*/g) ?? []) identifiers.add(word);
		for (const name of file.content.match(CONFIG_NAME_RE) ?? []) declared.add(name);
		const declaration = file.path.endsWith('.cs')
			? CS_DECLARATION_RE
			: /\.(ts|svelte)$/.test(file.path)
				? TS_DECLARATION_RE
				: undefined;
		if (!declaration) continue;
		for (const match of file.content.matchAll(declaration)) {
			const name = match[1] ?? '';
			declared.add(name);
			if (name.endsWith('Attribute')) declared.add(name.slice(0, -'Attribute'.length));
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
	return { paths, stems, declared, identifiers, skills, agents };
}

function hasPath(idx: Index, ref: string): boolean {
	const path = ref.replace(/^\$lib\//, 'src/frontend/src/lib/').replace(/\/$/, '');
	// A layer-relative path (`Infrastructure/Caching`) also matches under `MyProject.Infrastructure/`
	return idx.paths.some(
		(p) =>
			p === path ||
			p.startsWith(`${path}/`) ||
			[`/${path}`, `.${path}`].some((tail) => p.endsWith(tail) || p.includes(`${tail}/`))
	);
}

function looksLikePath(part: string): boolean {
	if (/^https?:/.test(part)) return false;
	return /^[\w$.[\]()-]+(\/[\w$.[\]()-]*)+$/.test(part) || PATH_EXT_RE.test(part);
}

/**
 * Splits a code span or code line into candidate path tokens. A pattern
 * (`Controllers/{Controller}Tests.cs`, `*.liquid`) is cut to the folder before
 * its first placeholder, which must exist.
 */
function pathTokens(code: string): string[] {
	return code
		.split(/[\s,()"'`;=|]+/)
		.map((t) => t.replace(/^\$\{\w+\}\//, '').replace(/[:.]+$/, ''))
		.map((t) => {
			const placeholder = t.search(/[{}*<>]/);
			return placeholder < 0 ? t : t.slice(0, t.lastIndexOf('/', placeholder) + 1);
		})
		.filter((t) => t.includes('/') || PATH_EXT_RE.test(t))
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

	// FILEMAP names members and keys too, so any identifier there counts as project-owned
	const names = file.path === 'FILEMAP.md' ? 'identifiers' : 'declared';

	function checkWord(line: number, word: string) {
		if (word.length < 6 || !/[A-Z]/.test(word) || FRAMEWORK_NAMES.has(word)) return;
		const absent = full.stems.has(word)
			? !idx.stems.has(word)
			: full[names].has(word) && !idx[names].has(word);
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
		// A skill or agent description is prose that triggers the skill, so its bare names count
		if (/^description:/.test(line)) {
			for (const ref of pathTokens(line)) checkPath(n, ref);
			for (const word of line.match(/(?<![\w.-])[A-Za-z_]\w*(?![\w-])/g) ?? []) checkWord(n, word);
		}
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

/**
 * Markdown that gating can break: a heading or table glued to the line before it,
 * a double blank line, a heading with nothing under it, a list intro with no list,
 * a table row with a different column count, or a "Top N" heading over another count.
 */
function malformed(content: string): string[] {
	const problems: string[] = [];
	const lines = content.split('\n');
	const isHeading = (l: string) => /^#{1,6}\s/.test(l);
	const level = (l: string) => /^#+/.exec(l)?.[0].length ?? 0;
	const cells = (l: string) =>
		l
			.replace(/`[^`]*`/g, 'x')
			.replace(/\\\|/g, '')
			.split('|').length;
	let fenced = false;
	let header: number | undefined;
	for (const [i, line] of lines.entries()) {
		const n = i + 1;
		const prev = lines[i - 1] ?? '';
		if (line.includes('@feature') || /<!--\s*@end/.test(line))
			problems.push(`${n}: leftover marker`);
		if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
		if (fenced || /^\s*(```|~~~)/.test(line)) continue;
		const nextIndex = lines.findIndex((l, j) => j > i && l.trim() !== '');
		const next = nextIndex < 0 ? '' : (lines[nextIndex] ?? '');
		if (line.trim() === '' && i > 0 && prev.trim() === '') problems.push(`${n}: double blank line`);
		if (isHeading(line)) {
			if (i > 0 && prev.trim() !== '' && !/^(---|<\/?details>?|<summary>)/.test(prev))
				problems.push(`${n}: no blank line before ${line}`);
			if (!next || (isHeading(next) && level(next) <= level(line)))
				problems.push(`${n}: empty section ${line}`);
			const top = /\bTop (\d+)\b/.exec(line)?.[1];
			if (top) {
				const rows = lines.slice(nextIndex).findIndex((l) => !l.startsWith('|')) - 2;
				if (rows !== Number(top)) problems.push(`${n}: ${line} lists ${rows} rows`);
			}
		}
		if (
			/:\s*$/.test(line) &&
			/\s/.test(line.trim()) &&
			(!next || isHeading(next) || next === '---')
		)
			problems.push(`${n}: dangling intro ${line}`);
		if (line.startsWith('|')) {
			if (header === undefined) {
				header = cells(line);
				if (prev.trim() !== '') problems.push(`${n}: no blank line before table`);
			} else if (cells(line) !== header) problems.push(`${n}: column count in ${line}`);
		} else header = undefined;
	}
	return problems;
}

/** GitHub's heading anchor: lowercased, punctuation dropped, spaces to hyphens. */
function slug(heading: string): string {
	return heading
		.trim()
		.toLowerCase()
		.replace(/<[^>]+>/g, '')
		.replace(/[^\p{L}\p{N}\s_-]/gu, '')
		.replace(/\s/g, '-');
}

/** Heading texts of each Markdown file, plus the `<summary>` labels of collapsed sections. */
function headingsOf(project: GeneratedProject): Map<string, string[]> {
	const headings = new Map<string, string[]>();
	for (const file of project.files) {
		if (!file.path.endsWith('.md')) continue;
		let fenced = false;
		const list: string[] = [];
		for (const line of file.content.split('\n')) {
			if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
			if (fenced) continue;
			const text = /^#{1,6}\s+(.+)$/.exec(line)?.[1] ?? /<summary>(.+)<\/summary>/.exec(line)?.[1];
			if (text) list.push(text.replace(/`/g, ''));
		}
		headings.set(file.path, list);
	}
	return headings;
}

/**
 * Anchored links (`docs/x.md#section`, `#section`) must point at a heading the
 * render ships. Named sections (`` `docs/x.md` (Section, Other Section) ``) are
 * checked part by part, for each part that names a heading of the all-features render.
 */
function brokenSections(
	file: { path: string; content: string },
	headings: Map<string, string[]>,
	fullHeadings: Map<string, string[]>
) {
	const broken: string[] = [];
	const dir = posix.dirname(file.path);
	const has = (map: Map<string, string[]>, target: string, test: (h: string) => boolean) =>
		(map.get(target) ?? []).some(test);
	for (const [i, line] of file.content.split('\n').entries()) {
		for (const match of line.matchAll(/\]\(<?([^)\s#>]*)#([^)\s>]+)>?\)/g)) {
			const target = match[1] ? posix.normalize(posix.join(dir, match[1])) : file.path;
			const anchor = decodeURIComponent(match[2] ?? '');
			if (!target.endsWith('.md') || !headings.has(target)) continue;
			// GitHub numbers repeated headings (`-1`, `-2`); compare without that suffix
			const base = anchor.replace(/-\d+$/, '');
			if (!has(headings, target, (h) => slug(h) === anchor || slug(h) === base))
				broken.push(`${i + 1}: #${anchor} in ${target}`);
		}
		for (const match of line.matchAll(/`((?:docs\/)?[\w./-]+\.md)` \(([A-Z][^()]*?)\)/g)) {
			const target = match[1] ?? '';
			if (!headings.has(target)) continue;
			for (const part of (match[2] ?? '').split(/,\s*/)) {
				// A named section is a heading or the start of one (`Tests` for `Tests (Upgrade)`)
				const names = (h: string) => h.toLowerCase().startsWith(part.toLowerCase());
				if (has(fullHeadings, target, names) && !has(headings, target, names))
					broken.push(`${i + 1}: ${target} (${part})`);
			}
		}
	}
	return broken;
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
	let fullHeadings: Map<string, string[]>;
	beforeAll(() => {
		const project = render(everything);
		full = index(project);
		fullHeadings = headingsOf(project);
	});

	it('every allowlisted framework name is declared by a project file', () => {
		const undeclared = [...FRAMEWORK_NAMES.keys()].filter((name) => !full.identifiers.has(name));
		expect(undeclared).toEqual([]);
	});

	it('every allowlisted path is shipped by the all-features render', () => {
		const unshipped = [...PATH_ALLOWLIST.keys()].filter((path) => !hasPath(full, path));
		expect(unshipped).toEqual([]);
	});

	it.each(matrix)('$name has well-formed docs', ({ features }) => {
		const problems = render(features)
			.files.filter((f) => DOC_RE.test(f.path) && f.path.endsWith('.md'))
			.flatMap((f) => malformed(f.content).map((m) => `${f.path}:${m}`));
		expect(problems).toEqual([]);
	});

	it.each(matrix)('$name links only to sections it ships', ({ features }) => {
		const project = render(features);
		const headings = headingsOf(project);
		const broken = project.files
			.filter((f) => DOC_RE.test(f.path) && f.path.endsWith('.md'))
			.flatMap((f) => brokenSections(f, headings, fullHeadings).map((m) => `${f.path}:${m}`));
		expect(broken).toEqual([]);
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
