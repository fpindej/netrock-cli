<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Icon from '../shell/Icon.svelte';
	import { buildTree, defaultExpanded, type TreeFolder } from './tree.ts';

	interface Props {
		paths: string[];
		added: ReadonlySet<string>;
		filter: string;
		selected?: string;
		onselect: (path: string) => void;
	}

	let { paths, added, filter, selected, onselect }: Props = $props();

	/** Filter results beyond this are summarized, not rendered. */
	const MAX_MATCHES = 200;

	let tree = $derived(buildTree(paths));
	// svelte-ignore state_referenced_locally
	const expanded = new SvelteSet<string>(defaultExpanded(paths));

	let query = $derived(filter.trim().toLowerCase());
	let matches = $derived(query ? paths.filter((p) => p.toLowerCase().includes(query)) : []);

	function toggle(path: string) {
		if (expanded.has(path)) expanded.delete(path);
		else expanded.add(path);
	}

	const ROW =
		'row text-text-secondary hover:bg-raised hover:text-text flex w-full min-w-0 items-center gap-2 rounded-control px-2 text-left text-sm min-h-8 pointer-coarse:min-h-11';
</script>

{#snippet fileRow(file: { name: string; path: string }, label: string)}
	<button
		type="button"
		class="{ROW} font-mono"
		class:is-added={added.has(file.path)}
		aria-current={selected === file.path ? 'true' : undefined}
		title={file.path}
		data-path={file.path}
		onclick={() => onselect(file.path)}
	>
		<Icon name="file" class="text-text-muted" />
		<span class="min-w-0 flex-1 truncate">{label}</span>
		{#if added.has(file.path)}
			<span class="text-accent-text shrink-0 font-mono" aria-hidden="true">+</span>
			<span class="sr-only">, added</span>
		{/if}
	</button>
{/snippet}

{#snippet folderBody(folder: TreeFolder)}
	<ul class="folder-body">
		{#each folder.folders as child (child.path)}
			{@const open = expanded.has(child.path)}
			<li>
				<button
					type="button"
					class={ROW}
					aria-expanded={open}
					aria-label="{child.name}, {child.count} {child.count === 1 ? 'file' : 'files'}"
					title={child.path}
					onclick={() => toggle(child.path)}
				>
					<Icon name={open ? 'chevron-down' : 'chevron-right'} class="text-text-muted" />
					<Icon name="folder" class="text-text-muted" />
					<span class="flex min-w-0 items-baseline"
						><span class="text-text min-w-0 truncate">{child.name}</span><span
							class="text-text-muted shrink-0 font-mono text-xs tabular-nums"
							>, {child.count} {child.count === 1 ? 'file' : 'files'}</span
						></span
					>
				</button>
				{#if open}
					<div class="pl-4">{@render folderBody(child)}</div>
				{/if}
			</li>
		{/each}
		{#each folder.files as file (file.path)}
			<li>{@render fileRow(file, file.name)}</li>
		{/each}
	</ul>
{/snippet}

{#if query}
	{#if matches.length === 0}
		<p class="text-text-muted px-2 py-2 text-caption">No files match.</p>
	{:else}
		<ul>
			{#each matches.slice(0, MAX_MATCHES) as path (path)}
				<li>{@render fileRow({ name: path, path }, path)}</li>
			{/each}
		</ul>
		{#if matches.length > MAX_MATCHES}
			<p class="text-text-muted px-2 py-2 text-caption">
				Showing {MAX_MATCHES} of {matches.length}. Type more to narrow it down.
			</p>
		{/if}
	{/if}
{:else}
	{@render folderBody(tree.root)}
{/if}

<style>
	.folder-body {
		content-visibility: auto;
	}

	.row[aria-current='true'] {
		background-color: var(--color-raised);
		color: var(--color-text);
		box-shadow: inset 2px 0 0 var(--color-accent);
	}

	.is-added {
		animation: added-fade 2s var(--ease-exit) both;
	}

	@keyframes added-fade {
		from {
			background-color: var(--color-accent-tint);
		}
		to {
			background-color: transparent;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.is-added {
			animation: none;
		}
	}
</style>
