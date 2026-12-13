import { describe, expect, it } from 'vitest';
import { featureDefinitions } from '@netrock/core';
import { joinNames, layoutDependencyGraph } from './dependencyGraph.ts';

describe('layoutDependencyGraph', () => {
	const layout = layoutDependencyGraph(featureDefinitions);

	it('places every feature once, Core in the first column', () => {
		expect(layout.nodes).toHaveLength(featureDefinitions.length);
		const core = layout.nodes.find((n) => n.id === 'core');
		expect(core?.x).toBe(Math.min(...layout.nodes.map((n) => n.x)));
	});

	it('drops edges implied through another dependency', () => {
		expect(layout.edges.some((e) => e.from === 'core' && e.to === 'auth')).toBe(false);
		expect(layout.edges.some((e) => e.from === 'email' && e.to === 'auth')).toBe(true);
	});

	it('keeps nodes inside the canvas without overlaps', () => {
		for (const node of layout.nodes) {
			expect(node.x + layout.nodeWidth).toBeLessThanOrEqual(layout.width);
			expect(node.y + layout.nodeHeight).toBeLessThanOrEqual(layout.height);
		}
		const spots = new Set(layout.nodes.map((n) => `${n.x}:${n.y}`));
		expect(spots.size).toBe(layout.nodes.length);
	});

	it('describes every direct dependency in words', () => {
		const auth = featureDefinitions.find((f) => f.id === 'auth');
		const names = (auth?.dependencies ?? []).map(
			(id) => featureDefinitions.find((f) => f.id === id)?.name
		);
		expect(layout.sentences).toContain(`${auth?.name} needs ${names.join(' and ')}.`);
		expect(layout.sentences).toHaveLength(featureDefinitions.length);
	});

	it('joins names in plain English', () => {
		expect(joinNames(['A'])).toBe('A');
		expect(joinNames(['A', 'B', 'C'])).toBe('A, B and C');
	});
});
