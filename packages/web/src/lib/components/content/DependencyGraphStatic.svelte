<script lang="ts">
	import type { GraphLayout } from './dependencyGraph.ts';

	interface Props {
		layout: GraphLayout;
	}

	let { layout }: Props = $props();
</script>

<figure class="min-w-0">
	<!-- Scroll regions must be keyboard focusable (WCAG 2.1.1) -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="overflow-x-auto rounded-card border border-border-subtle bg-surface p-3 sm:p-4"
		role="region"
		tabindex="0"
		aria-label="Dependency graph, scrolls horizontally"
	>
		<svg
			class="block"
			width={layout.width}
			height={layout.height}
			viewBox="0 0 {layout.width} {layout.height}"
			role="img"
			aria-labelledby="dependency-graph-caption"
		>
			<defs>
				<marker
					id="dependency-arrow"
					viewBox="0 0 6 6"
					refX="0"
					refY="3"
					markerWidth="6"
					markerHeight="6"
					orient="auto"
				>
					<path d="M0 0L6 3L0 6z" class="fill-border-control" />
				</marker>
			</defs>
			<g fill="none" class="stroke-border-control" stroke-width="1.25">
				{#each layout.edges as edge (edge.from + edge.to)}
					<path d={edge.d} marker-end="url(#dependency-arrow)" />
				{/each}
			</g>
			{#each layout.nodes as node (node.id)}
				<g transform="translate({node.x} {node.y})">
					<rect
						width={layout.nodeWidth}
						height={layout.nodeHeight}
						rx="6"
						class="fill-raised {node.required ? 'stroke-accent' : 'stroke-border-control'}"
						stroke-width="1"
					/>
					<text
						x="12"
						y={layout.nodeHeight / 2}
						dominant-baseline="central"
						class="fill-text font-mono"
						font-size="12">{node.name}</text
					>
				</g>
			{/each}
		</svg>
	</div>
	<figcaption id="dependency-graph-caption" class="mt-3 text-caption text-text-muted">
		Each arrow points from a feature to one that needs it. Orange outlines mark features every
		project includes. The list below says the same in words.
	</figcaption>
</figure>
