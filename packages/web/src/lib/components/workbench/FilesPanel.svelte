<script lang="ts">
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import { announcer } from '#lib/announce.svelte.ts';
	import { engine } from '#lib/state/engine.svelte.ts';
	import Icon from '../shell/Icon.svelte';
	import FileTree from './FileTree.svelte';
	import FileViewer from './FileViewer.svelte';
	import { buildTree } from './tree.ts';
	import { FIELD, SECONDARY } from './styles.ts';
	import { workbench } from './workbench.svelte.ts';

	interface Props {
		variant: 'tab' | 'dialog';
	}

	let { variant }: Props = $props();

	/** Delay before the filter result count is announced. */
	const FILTER_ANNOUNCE_MS = 400;

	let filter = $state('');
	let selected = $state<string | null>(null);
	let content = $state<string | null>(null);
	let size = $state(0);
	let loading = $state(false);
	/** The last read of the selected file failed. */
	let readError = $state(false);
	/** Dialog variant: showing the viewer instead of the tree. */
	let viewing = $state(false);
	let filterTimer: ReturnType<typeof setTimeout> | undefined;
	let readToken = 0;
	let treeEl = $state<HTMLDivElement>();
	let viewerEl = $state<HTMLDivElement>();

	let result = $derived(engine.result);
	let folderCount = $derived(result ? buildTree(result.paths).folderCount : 0);
	let headingId = $derived(`file-viewer-title-${variant}`);
	let templatesKB = $derived(Math.round(engine.templateBytes / 1024).toLocaleString('en-US'));

	onMount(() => engine.start());
	onDestroy(() => clearTimeout(filterTimer));

	// After a change the open file closes if it left the project, else its content is read again
	$effect(() => {
		const latest = result;
		if (!latest) return;
		untrack(() => {
			if (!selected) return;
			if (!latest.paths.includes(selected)) {
				selected = null;
				viewing = false;
			} else {
				read(selected, false);
			}
		});
	});

	function onfilter(value: string) {
		filter = value;
		clearTimeout(filterTimer);
		const query = value.trim().toLowerCase();
		if (!query || !result) return;
		filterTimer = setTimeout(() => {
			const n = result?.paths.filter((p) => p.toLowerCase().includes(query)).length ?? 0;
			announcer.say(`${n} ${n === 1 ? 'file matches' : 'files match'}.`);
		}, FILTER_ANNOUNCE_MS);
	}

	async function open(path: string) {
		selected = path;
		const index = result?.paths.indexOf(path) ?? -1;
		size = index >= 0 ? (result?.sizes[index] ?? 0) : 0;
		const reading = read(path, true);
		if (variant === 'dialog') {
			viewing = true;
			await tick();
			document.getElementById(headingId)?.focus();
		} else {
			revealViewer();
		}
		await reading;
	}

	/**
	 * Reads a file into the viewer; only the latest read wins. A refresh after a
	 * change keeps the old content on screen until the new content arrives.
	 */
	async function read(path: string, showLoading: boolean) {
		const token = ++readToken;
		if (showLoading) loading = true;
		readError = false;
		try {
			const file = await engine.readFile(path);
			if (token !== readToken) return;
			content = file.text;
			size = file.size;
		} catch {
			if (token !== readToken) return;
			content = null;
			readError = true;
		} finally {
			if (token === readToken) loading = false;
		}
	}

	/** Before the panel sticks, the tab's viewer can start below the fold; bring it into view. */
	function revealViewer() {
		const top = viewerEl?.getBoundingClientRect().top ?? 0;
		if (top > innerHeight - 160) viewerEl?.scrollIntoView({ block: 'nearest' });
	}

	async function back() {
		const path = selected;
		viewing = false;
		await tick();
		if (path) {
			treeEl?.querySelector<HTMLButtonElement>(`[data-path="${CSS.escape(path)}"]`)?.focus();
		}
	}
</script>

<div class="files flex h-full min-h-0 min-w-0 flex-col gap-3" class:is-tab={variant === 'tab'}>
	{#if engine.status === 'error'}
		<div class="flex flex-col items-start gap-2 py-2" role="alert">
			<p class="text-danger flex items-center gap-1.5 text-sm">
				<Icon name="warning" />
				Could not load templates.
			</p>
			<button type="button" class={SECONDARY} onclick={() => engine.retry()}>Retry</button>
		</div>
	{:else if !result}
		<div class="flex flex-col gap-2 py-2">
			<p class="text-text-secondary text-caption" id="templates-progress-label">
				Loading templates, about {templatesKB} KB, once.
			</p>
			<progress
				class="templates-progress w-full"
				max="1"
				value={engine.progress}
				aria-labelledby="templates-progress-label"
			></progress>
		</div>
	{:else}
		{#if !(variant === 'dialog' && viewing)}
			<div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
				<p class="text-text-muted font-mono text-xs tabular-nums">
					{result.totalFiles} files / {folderCount} folders
				</p>
				<label class="relative ml-auto w-full min-w-0 sm:w-56">
					<span class="sr-only">Filter files</span>
					<Icon
						name="search"
						class="text-text-muted pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
					/>
					<input
						type="search"
						autocomplete="off"
						spellcheck="false"
						placeholder="Filter files"
						value={filter}
						class="{FIELD} pl-8"
						oninput={(event) => onfilter(event.currentTarget.value)}
					/>
				</label>
			</div>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				bind:this={treeEl}
				class="tree min-h-0 overflow-auto"
				role="region"
				aria-label="File tree"
				tabindex="0"
			>
				<FileTree
					paths={result.paths}
					added={workbench.added}
					{filter}
					selected={selected ?? undefined}
					onselect={open}
				/>
			</div>
		{/if}
		{#if variant === 'tab' || viewing}
			<div bind:this={viewerEl} class="viewer-wrap min-h-0 min-w-0 overflow-auto">
				{#if variant === 'dialog'}
					<button type="button" class="{SECONDARY} mb-3" onclick={back}>
						<Icon name="chevron-right" class="rotate-180" />
						Back to files
					</button>
				{/if}
				<FileViewer
					path={selected}
					{content}
					{size}
					binary={!loading && !readError && selected !== null && content === null}
					error={readError}
					{loading}
					{headingId}
					onretry={() => selected && read(selected, true)}
				/>
			</div>
		{/if}
	{/if}
</div>

<style>
	.is-tab .tree {
		max-height: 45%;
		flex: 0 1 auto;
	}

	.is-tab .viewer-wrap {
		flex: 1 1 0;
		border-top: 1px solid var(--color-border-subtle);
		padding-top: 0.75rem;
	}

	.templates-progress {
		appearance: none;
		height: 6px;
		border-radius: 3px;
		background-color: var(--color-raised);
		accent-color: var(--color-accent);
	}

	.templates-progress::-webkit-progress-bar {
		background-color: var(--color-raised);
		border-radius: 3px;
	}

	.templates-progress::-webkit-progress-value {
		background-color: var(--color-accent);
		border-radius: 3px;
	}

	.templates-progress::-moz-progress-bar {
		background-color: var(--color-accent);
		border-radius: 3px;
	}
</style>
