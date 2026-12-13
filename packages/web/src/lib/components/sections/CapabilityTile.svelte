<script lang="ts">
	import { proofUrl } from '#lib/content/proofs.ts';
	import Icon from '#lib/components/shell/Icon.svelte';
	import type { Capability } from '#lib/content/capabilities.ts';

	interface Props {
		tile: Capability;
		/** How many of the tile's features are on: all, some or none. */
		status: 'all' | 'some' | 'none';
		/** Button text for the missing features, e.g. "Add File storage". */
		addLabel: string;
		netrockVersion: string;
		onadd: () => void;
	}

	let { tile, status, addLabel, netrockVersion, onadd }: Props = $props();

	/** Last path segment, keeping the trailing slash of folders. */
	function shortPath(path: string): string {
		const folder = path.endsWith('/');
		const name = path.replace(/\/$/, '').split('/').pop() ?? path;
		return folder ? `${name}/` : name;
	}
</script>

<article
	data-reveal
	aria-labelledby="capability-{tile.id}"
	class="border-border-subtle bg-surface flex min-w-0 flex-col rounded-card border p-5"
>
	<h3 id="capability-{tile.id}" class="text-h3 text-text">{tile.title}</h3>
	<p class="text-small text-text-secondary mt-2">{tile.body}</p>

	<div class="mt-4 mb-4 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
		<span class="text-label text-text-muted font-mono uppercase">Proof</span>
		<ul class="flex min-w-0 flex-wrap gap-x-3">
			{#each tile.proofs as path (path)}
				<li class="min-w-0">
					<a
						href={proofUrl(path, netrockVersion)}
						rel="noreferrer"
						class="text-accent-text inline-flex min-h-6 items-center py-1 font-mono text-xs [overflow-wrap:anywhere] underline-offset-2 hover:underline focus-visible:underline pointer-coarse:min-h-11 pointer-coarse:min-w-11"
						><span class="sr-only">{path} in NETrock {netrockVersion}</span><span aria-hidden="true"
							>{shortPath(path)}</span
						></a
					>
				</li>
			{/each}
		</ul>
	</div>

	<div
		class="border-border-subtle mt-auto flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 border-t pt-3"
	>
		{#if status === 'all'}
			<p class="text-small text-success inline-flex items-center gap-1.5">
				<Icon name="check" />
				In your project
			</p>
		{:else}
			{#if status === 'some'}
				<p class="text-small text-text-secondary inline-flex items-center gap-1.5">
					<Icon name="check" />
					Partly in your project
				</p>
			{:else}
				<p class="text-small text-text-muted inline-flex items-center gap-1.5">
					<Icon name="minus" />
					Not selected
				</p>
			{/if}
			<button
				type="button"
				onclick={onadd}
				class="text-accent-text text-small inline-flex min-h-8 items-center gap-1.5 rounded-control px-1 text-start underline-offset-2 hover:underline focus-visible:underline pointer-coarse:min-h-11"
			>
				<Icon name="plus" />
				<span>{addLabel}</span>
			</button>
		{/if}
	</div>
</article>
