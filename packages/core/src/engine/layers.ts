import type { ProjectNames } from './naming.js';

/** A Clean Architecture layer (or repository area) a generated file belongs to. */
export type LayerId =
	| 'webapi'
	| 'application'
	| 'infrastructure'
	| 'domain'
	| 'aspire'
	| 'tests'
	| 'frontend'
	| 'claude'
	| 'repo';

/** Layers in display order with their labels. */
export const layers: readonly { id: LayerId; label: string }[] = [
	{ id: 'webapi', label: 'WebApi' },
	{ id: 'application', label: 'Application' },
	{ id: 'infrastructure', label: 'Infrastructure' },
	{ id: 'domain', label: 'Domain and Shared' },
	{ id: 'aspire', label: 'Aspire host' },
	{ id: 'tests', label: 'Tests' },
	{ id: 'frontend', label: 'Frontend' },
	{ id: 'claude', label: 'Claude Code' },
	{ id: 'repo', label: 'Repo and docs' }
];

const CLAUDE_ROOT_FILES = new Set(['CLAUDE.md', 'FILEMAP.md', '.mcp.json']);

/**
 * Maps a generated file path (namespace already substituted) to its layer.
 *
 * @param path - Output path relative to the project root, with `/` separators
 * @param names - The project's derived names
 */
export function getLayer(path: string, names: ProjectNames): LayerId {
	const backend = `src/backend/${names.pascalCase}.`;
	if (path.startsWith(backend)) {
		const project = path.slice(backend.length).split('/')[0];
		switch (project) {
			case 'WebApi':
				return 'webapi';
			case 'Application':
				return 'application';
			case 'Infrastructure':
				return 'infrastructure';
			case 'Domain':
			case 'Shared':
				return 'domain';
			case 'AppHost':
			case 'ServiceDefaults':
				return 'aspire';
		}
	}
	if (path.startsWith('src/backend/HealthProbe/')) return 'aspire';
	if (path.startsWith('src/backend/tests/')) return 'tests';
	if (path.startsWith('src/frontend/')) return 'frontend';
	if (path.startsWith('.claude/') || CLAUDE_ROOT_FILES.has(path)) return 'claude';
	return 'repo';
}

/**
 * Counts files per layer, in {@link layers} order. Layers without files count 0.
 */
export function countByLayer(
	paths: Iterable<string>,
	names: ProjectNames
): Record<LayerId, number> {
	const counts = Object.fromEntries(layers.map((l) => [l.id, 0])) as Record<LayerId, number>;
	for (const path of paths) counts[getLayer(path, names)]++;
	return counts;
}
