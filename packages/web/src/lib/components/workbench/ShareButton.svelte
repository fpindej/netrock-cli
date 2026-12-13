<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { announcer } from '#lib/announce.svelte.ts';
	import Icon from '../shell/Icon.svelte';
	import { COPIED_MS, copyText } from '../sections/clipboard.ts';
	import { FIELD, SECONDARY } from './styles.ts';

	interface Props {
		getUrl: () => string;
	}

	let { getUrl }: Props = $props();

	let status = $state<'idle' | 'copied' | 'fallback'>('idle');
	let url = $state('');
	let input = $state<HTMLInputElement>();
	let timer: ReturnType<typeof setTimeout> | undefined;

	onDestroy(() => clearTimeout(timer));

	async function share() {
		clearTimeout(timer);
		url = getUrl();
		if (await copyText(url)) {
			status = 'copied';
			announcer.say('Share link copied.');
			timer = setTimeout(() => (status = 'idle'), COPIED_MS);
			return;
		}
		status = 'fallback';
		await tick();
		input?.focus();
		input?.select();
	}
</script>

<div class="min-w-0">
	<button type="button" class="{SECONDARY} w-full" onclick={share}>
		<Icon
			name={status === 'copied' ? 'check' : 'link'}
			class={status === 'copied' ? 'text-success' : ''}
		/>
		{status === 'copied' ? 'Link copied' : 'Copy share link'}
	</button>
	{#if status === 'fallback'}
		<label class="mt-2 block">
			<span class="text-text-muted text-caption">Share link</span>
			<input bind:this={input} type="text" readonly value={url} class="{FIELD} mt-1" />
		</label>
	{/if}
</div>
