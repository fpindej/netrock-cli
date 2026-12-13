<script lang="ts">
	import { onMount } from 'svelte';
	import { revealOnScroll } from '#lib/motion.ts';
	import ArchitectureDiagram from './ArchitectureDiagram.svelte';

	const LAYERS: { name: string; text: string }[] = [
		{ name: 'WebApi', text: 'controllers, DTOs, validation, the HTTP contract.' },
		{ name: 'Application', text: 'use cases, interfaces, Result types.' },
		{ name: 'Infrastructure', text: 'EF Core, Identity, storage, email, jobs.' },
		{ name: 'Domain', text: 'entities and rules, no dependencies.' }
	];

	let root: HTMLElement | undefined = $state();

	onMount(() => (root ? revealOnScroll(root) : undefined));
</script>

<section
	bind:this={root}
	id="architecture"
	aria-labelledby="architecture-title"
	class="border-border-subtle border-t py-16 md:py-24"
>
	<div class="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
		<h2 id="architecture-title" data-reveal class="text-h2 text-text">
			Boring architecture, on purpose
		</h2>
		<div class="mt-8 grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-8">
			<div data-reveal class="min-w-0 lg:col-span-7">
				<ArchitectureDiagram />
			</div>
			<div data-reveal class="min-w-0 lg:col-span-5">
				<h3 class="text-h3 text-text">Layers</h3>
				<ul class="mt-4 flex flex-col gap-3">
					{#each LAYERS as layer (layer.name)}
						<li class="border-border-subtle bg-surface rounded-card border px-4 py-3">
							<span class="text-text font-mono text-sm font-semibold">{layer.name}:</span>
							<span class="text-small text-text-secondary">{layer.text}</span>
						</li>
					{/each}
				</ul>
				<p class="text-small text-text-muted mt-4">
					Architecture tests fail <code class="text-text-secondary font-mono">dotnet test</code> when
					a layer depends on one it should not.
				</p>
			</div>
		</div>
	</div>
</section>
