<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		/** "{on} of {total} on". */
		onCount: string;
		children: Snippet;
	}

	let { label, onCount, children }: Props = $props();
</script>

<fieldset class="min-w-0">
	<legend class="flex w-full items-baseline gap-2">
		<span class="text-text text-h3 font-semibold">{label}</span>
		<span class="text-text-muted font-mono text-xs tabular-nums">{onCount}</span>
	</legend>
	<div class="cards mt-3 grid gap-3">
		{@render children()}
	</div>
</fieldset>

<style>
	/* 1 column below 768px; 2 from 768px, except in the 1024-1279 two-panel squeeze */
	@media (min-width: 768px) {
		.cards {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 1024px) and (max-width: 1279px) {
		.cards {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
