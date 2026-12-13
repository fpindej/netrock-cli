<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { FeatureId } from '@netrock/core';
	import { stats } from 'virtual:stats';
	import { getFeature } from '#lib/configModel.ts';
	import { prefersReducedMotion, revealOnScroll } from '#lib/motion.ts';
	import { config } from '#lib/state/config.svelte.ts';
	import { joinList } from '#lib/components/workbench/format.ts';
	import { workbench } from '#lib/components/workbench/workbench.svelte.ts';
	import CapabilityTile from './CapabilityTile.svelte';
	import { capabilities, type Capability } from '#lib/content/capabilities.ts';

	let root: HTMLElement | undefined = $state();

	onMount(() => (root ? revealOnScroll(root) : undefined));

	function missing(tile: Capability): FeatureId[] {
		return tile.gates.filter((id) => !config.resolved.has(id));
	}

	function status(tile: Capability): 'all' | 'some' | 'none' {
		const count = missing(tile).length;
		if (count === 0) return 'all';
		return count === tile.gates.length ? 'none' : 'some';
	}

	function addLabel(tile: Capability): string {
		return `Add ${joinList(missing(tile).map((id) => getFeature(id)?.name ?? id))}`;
	}

	/** Turns on the tile's missing features, then moves focus to the first one's card. */
	async function add(tile: Capability) {
		const ids = missing(tile);
		for (const id of ids) {
			if (config.resolved.has(id)) continue;
			if (id === 'frontend') workbench.setFrontend(true);
			else workbench.toggle(id);
		}
		await tick();
		const first = ids[0];
		const target =
			(first && document.getElementById(`feature-${first}`)) ||
			document.getElementById('configure');
		if (!target) return;
		target.focus({ preventScroll: true });
		target.scrollIntoView({
			block: 'center',
			behavior: prefersReducedMotion() ? 'auto' : 'smooth'
		});
	}
</script>

<section
	bind:this={root}
	id="inside"
	aria-labelledby="inside-title"
	class="border-border-subtle border-t py-16 md:py-24"
>
	<div class="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
		<h2 id="inside-title" data-reveal class="text-h2 text-text max-w-[30ch]">
			Everything a real product needs before its first feature
		</h2>
		<div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
			{#each capabilities as tile (tile.id)}
				<CapabilityTile
					{tile}
					status={status(tile)}
					addLabel={addLabel(tile)}
					netrockVersion={stats.netrockVersion}
					onadd={() => add(tile)}
				/>
			{/each}
		</div>
	</div>
</section>
