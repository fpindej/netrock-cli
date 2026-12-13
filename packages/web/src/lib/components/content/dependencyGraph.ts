import type { Feature, FeatureId } from '@netrock/core';

export interface GraphNode {
	id: FeatureId;
	name: string;
	required: boolean;
	x: number;
	y: number;
}

export interface GraphEdge {
	from: FeatureId;
	to: FeatureId;
	/** SVG path from the dependency's right edge to the dependent's left edge. */
	d: string;
}

/** A static, left-to-right layout of the feature graph, computed at build. */
export interface GraphLayout {
	width: number;
	height: number;
	nodeWidth: number;
	nodeHeight: number;
	nodes: GraphNode[];
	edges: GraphEdge[];
	/** One plain sentence per feature, e.g. "Authentication needs Core and Email (SMTP)." */
	sentences: string[];
}

const CHAR_WIDTH = 7.2; // 12px JetBrains Mono advance
const NODE_PADDING = 12;
const NODE_HEIGHT = 36;
const ROW_GAP = 14;
const COLUMN_GAP = 56;
const MARGIN = 8;

/** "A", "A and B", "A, B and C". */
export function joinNames(names: string[]): string {
	if (names.length <= 1) return names.join('');
	return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * Lays out features in columns by dependency depth (Core on the left). Edges are
 * the transitive reduction of the dependency lists, so Core links only to the
 * features that need nothing else; the sentences keep every direct dependency.
 */
export function layoutDependencyGraph(definitions: Feature[]): GraphLayout {
	const byId = new Map(definitions.map((f) => [f.id, f]));
	const order = new Map(definitions.map((f, index) => [f.id, index]));
	const name = (id: FeatureId) => byId.get(id)?.name ?? id;

	const depthCache = new Map<FeatureId, number>();
	const depth = (id: FeatureId): number => {
		const cached = depthCache.get(id);
		if (cached !== undefined) return cached;
		const deps = byId.get(id)?.dependencies ?? [];
		const value = deps.length ? 1 + Math.max(...deps.map(depth)) : 0;
		depthCache.set(id, value);
		return value;
	};

	const reaches = (from: FeatureId, target: FeatureId): boolean =>
		(byId.get(from)?.dependencies ?? []).some((d) => d === target || reaches(d, target));

	const links: { from: FeatureId; to: FeatureId }[] = [];
	for (const feature of definitions) {
		for (const dep of feature.dependencies) {
			const implied = feature.dependencies.some((other) => other !== dep && reaches(other, dep));
			if (!implied) links.push({ from: dep, to: feature.id });
		}
	}

	const columns: FeatureId[][] = [];
	for (const feature of definitions) {
		const column = depth(feature.id);
		(columns[column] ??= []).push(feature.id);
	}

	const rows = Math.max(...columns.map((c) => c.length));
	const position = new Map<FeatureId, number>();
	const parents = (id: FeatureId) => links.filter((l) => l.to === id).map((l) => l.from);

	// The first two columns are centred in definition order. Later columns sit level with
	// their parents (barycenter), pushed apart to one row each and kept on the canvas.
	columns.forEach((column, index) => {
		const centred = (rows - column.length) / 2;
		const desired = new Map(
			column.map((id, row) => {
				const ys = parents(id).map((p) => position.get(p) ?? 0);
				const bary = ys.reduce((a, b) => a + b, 0) / (ys.length || 1);
				return [id, index < 2 || !ys.length ? centred + row : bary];
			})
		);
		const want = (id: FeatureId) => desired.get(id) ?? 0;
		column.sort((a, b) => want(a) - want(b) || (order.get(a) ?? 0) - (order.get(b) ?? 0));
		const placed: number[] = [];
		column.forEach((id, row) => {
			const previous = placed[row - 1];
			placed.push(previous === undefined ? want(id) : Math.max(want(id), previous + 1));
		});
		const drift = column.reduce((sum, id, row) => sum + want(id) - (placed[row] ?? 0), 0);
		const first = placed[0] ?? 0;
		const last = placed[placed.length - 1] ?? 0;
		const shift = Math.min(Math.max(drift / column.length, -first), rows - 1 - last);
		column.forEach((id, row) => position.set(id, (placed[row] ?? 0) + shift));
	});

	const longest = Math.max(...definitions.map((f) => f.name.length));
	const nodeWidth = Math.ceil(longest * CHAR_WIDTH + NODE_PADDING * 2);
	const nodes: GraphNode[] = columns.flatMap((column, columnIndex) =>
		column.map((id) => ({
			id,
			name: name(id),
			required: byId.get(id)?.required ?? false,
			x: MARGIN + columnIndex * (nodeWidth + COLUMN_GAP),
			y: MARGIN + (position.get(id) ?? 0) * (NODE_HEIGHT + ROW_GAP)
		}))
	);
	const nodeById = new Map(nodes.map((n) => [n.id, n]));

	const edges: GraphEdge[] = links.flatMap(({ from, to }) => {
		const a = nodeById.get(from);
		const b = nodeById.get(to);
		if (!a || !b) return [];
		const x1 = a.x + nodeWidth;
		const y1 = a.y + NODE_HEIGHT / 2;
		const x2 = b.x - 6;
		const y2 = b.y + NODE_HEIGHT / 2;
		const bend = Math.min(COLUMN_GAP, (x2 - x1) / 2);
		return [{ from, to, d: `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}` }];
	});

	const sentences = columns.flat().map((id) => {
		const feature = byId.get(id);
		const deps = (feature?.dependencies ?? []).map(name);
		const needs = deps.length
			? `${name(id)} needs ${joinNames(deps)}.`
			: `${name(id)} needs nothing.`;
		return feature?.required ? `${needs} Always included.` : needs;
	});

	return {
		width: MARGIN * 2 + columns.length * nodeWidth + (columns.length - 1) * COLUMN_GAP,
		height: MARGIN * 2 + rows * NODE_HEIGHT + (rows - 1) * ROW_GAP,
		nodeWidth,
		nodeHeight: NODE_HEIGHT,
		nodes,
		edges,
		sentences
	};
}
