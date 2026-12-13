<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { tweenNumber } from '#lib/motion.ts';
	import { formatBytes } from './format.ts';

	interface Props {
		features: number;
		files: number;
		approx: boolean;
		zipBytes?: number;
	}

	let { features, files, approx, zipBytes }: Props = $props();

	// The tween starts from the server-rendered value, so hydration shows no jump
	// svelte-ignore state_referenced_locally
	let shown = $state(files);
	let cancel = () => {};

	$effect(() => {
		const target = files;
		untrack(() => cancel());
		cancel = untrack(() => tweenNumber(shown, target, (value) => (shown = value)));
	});

	onDestroy(() => cancel());
</script>

<dl class="text-text-secondary flex flex-wrap gap-x-4 gap-y-1 font-mono text-sm tabular-nums">
	<div class="flex gap-1.5">
		<dt class="sr-only">Features</dt>
		<dd><span class="text-text">{features}</span> features</dd>
	</div>
	<div class="flex gap-1.5">
		<dt class="sr-only">Files</dt>
		<dd>
			{approx ? 'about ' : ''}<span class="text-text">{shown}</span> files
		</dd>
	</div>
	{#if zipBytes !== undefined}
		<div class="flex gap-1.5">
			<dt class="sr-only">ZIP size</dt>
			<dd>ZIP about <span class="text-text">{formatBytes(zipBytes)}</span></dd>
		</div>
	{/if}
</dl>
