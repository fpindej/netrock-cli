<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { announcer } from '#lib/announce.svelte.ts';
	import Icon from '../shell/Icon.svelte';
	import { COPIED_MS, copyText } from '../sections/clipboard.ts';
	import { formatBytes } from './format.ts';
	import { SECONDARY } from './styles.ts';

	interface Props {
		path: string | null;
		content: string | null;
		size: number;
		binary: boolean;
		/** The file could not be read. */
		error: boolean;
		loading: boolean;
		/** Id of the heading, focused when the dialog opens a file. */
		headingId: string;
		onretry: () => void;
	}

	let { path, content, size, binary, error, loading, headingId, onretry }: Props = $props();

	/** Lines shown before "Show all". */
	const LINE_CAP = 400;

	let showAll = $state(false);
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let pre = $state<HTMLPreElement>();

	let fileName = $derived(path?.split('/').at(-1) ?? '');
	let lines = $derived(content === null ? [] : content.replace(/\n$/, '').split('\n'));
	let visible = $derived(showAll ? lines : lines.slice(0, LINE_CAP));

	$effect(() => {
		void path;
		showAll = false;
		copied = false;
	});

	onDestroy(() => clearTimeout(timer));

	/** The button goes away once every line shows, so focus moves to the contents. */
	async function showAllLines() {
		showAll = true;
		await tick();
		pre?.focus();
	}

	async function copy() {
		if (content === null) return;
		clearTimeout(timer);
		if (await copyText(content)) {
			copied = true;
			announcer.say('File copied.');
			timer = setTimeout(() => (copied = false), COPIED_MS);
		}
	}
</script>

{#if path === null}
	<p class="text-text-muted p-3 text-caption">Select a file to see its contents.</p>
{:else}
	<div class="flex min-w-0 flex-col gap-2">
		<div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
			<h3
				id={headingId}
				tabindex="-1"
				class="breadcrumb text-text min-w-0 flex-1 font-mono text-caption"
				title={path}
			>
				<bdi>{path}</bdi>
			</h3>
			<span class="text-text-muted font-mono text-xs tabular-nums">{formatBytes(size)}</span>
			{#if !binary && content !== null}
				<button type="button" class={SECONDARY} onclick={copy}>
					<Icon name={copied ? 'check' : 'copy'} class={copied ? 'text-success' : ''} />
					{copied ? 'Copied' : 'Copy file'}
				</button>
			{/if}
		</div>

		{#if loading}
			<p class="text-text-muted text-caption">Loading {fileName}</p>
		{:else if error}
			<div class="flex flex-wrap items-center gap-2">
				<p class="text-danger flex items-start gap-1.5 text-caption">
					<Icon name="warning" class="mt-0.5" />
					Could not load this file.
				</p>
				<button type="button" class={SECONDARY} onclick={onretry}>Retry</button>
			</div>
		{:else if binary}
			<p class="text-text-secondary text-caption">
				Binary file, {formatBytes(size)}. Included in the ZIP as is.
			</p>
		{:else}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<pre
				bind:this={pre}
				tabindex="0"
				aria-label="Contents of {fileName}"
				class="viewer bg-code border-border-subtle text-snippet text-text rounded-control border py-2 font-mono">{#each visible as line, index (index)}<span
						class="line"
						><span class="ln text-text-muted" aria-hidden="true">{index + 1}</span><span
							class="code">{line || ' '}</span
						></span
					>{/each}</pre>
			{#if lines.length > visible.length}
				<button type="button" class="{SECONDARY} self-start" onclick={showAllLines}>
					Show all {lines.length} lines
				</button>
			{/if}
		{/if}
	</div>
{/if}

<style>
	.breadcrumb {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		direction: rtl;
		text-align: left;
	}

	.breadcrumb bdi {
		direction: ltr;
		unicode-bidi: isolate;
	}

	.viewer {
		overflow: auto;
		line-height: 1.6;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.line {
		display: grid;
		grid-template-columns: 4ch minmax(0, 1fr);
		gap: 1.5ch;
		padding-inline: 0.75rem;
	}

	.ln {
		text-align: right;
		user-select: none;
	}

	@media (min-width: 640px) {
		.viewer {
			white-space: pre;
			overflow-wrap: normal;
		}

		.line {
			grid-template-columns: 4ch max-content;
		}
	}
</style>
