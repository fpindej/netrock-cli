<script lang="ts">
	import { onDestroy } from 'svelte';
	import { announcer } from '#lib/announce.svelte.ts';
	import Icon from '#lib/components/shell/Icon.svelte';
	import { COPIED_MS, copyText, selectContents } from './clipboard.ts';

	interface Props {
		command: string;
		/** Accessible name of the copy button, e.g. "Copy step 2 command". */
		label: string;
	}

	let { command, label }: Props = $props();

	// Prefer wrapping after a slash, so narrow screens break paths between segments
	let parts = $derived(command.split(/(?<=\/)/));

	let status = $state<'idle' | 'copied' | 'selected'>('idle');
	let pre: HTMLPreElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		clearTimeout(timer);
		if (await copyText(command)) {
			status = 'copied';
			announcer.say('Command copied.');
			timer = setTimeout(() => (status = 'idle'), COPIED_MS);
		} else {
			// Clipboard blocked: select the text so it can be copied by hand
			if (pre) selectContents(pre);
			status = 'selected';
			announcer.say('Command selected. Copy it with your keyboard.');
		}
	}

	onDestroy(() => clearTimeout(timer));
</script>

<div class="min-w-0">
	<div class="bg-code border-border-subtle relative rounded-control border">
		<pre
			bind:this={pre}
			class="text-snippet text-text py-2.5 pr-12 pl-3 font-mono whitespace-pre-wrap [overflow-wrap:anywhere] pointer-coarse:py-3 pointer-coarse:pr-14"><code
				>{#each parts as part, index (index)}{#if index > 0}<wbr />{/if}{part}{/each}</code
			></pre>
		<button
			type="button"
			onclick={copy}
			aria-label={label}
			class="text-text-muted hover:text-text hover:bg-raised absolute top-0.5 right-0.5 inline-flex size-9 items-center justify-center rounded-control transition-colors duration-(--duration-hover) pointer-coarse:top-0 pointer-coarse:right-0 pointer-coarse:size-11"
		>
			<Icon
				name={status === 'copied' ? 'check' : 'copy'}
				class={status === 'copied' ? 'text-success' : ''}
			/>
		</button>
	</div>
	{#if status === 'selected'}
		<p class="text-caption text-text-muted mt-1">
			Selected. Press Ctrl+C (Cmd+C on a Mac) to copy.
		</p>
	{/if}
</div>
