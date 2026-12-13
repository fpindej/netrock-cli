<script lang="ts">
	import Icon from '../shell/Icon.svelte';
	import type { Change } from './workbench.svelte.ts';
	import { TEXT_BUTTON } from './styles.ts';

	interface Props {
		change: Change | null;
		canUndo: boolean;
		onundo: () => void;
	}

	let { change, canUndo, onundo }: Props = $props();
</script>

{#if change}
	<p
		id="last-change"
		tabindex="-1"
		class="text-text-secondary flex flex-wrap items-center gap-x-2 font-mono text-caption tabular-nums"
	>
		{#if change.undone}
			<span>Undone.</span>
		{:else}
			<span class="min-w-0 [overflow-wrap:anywhere]">
				{#if change.added !== null && change.removed !== null}
					<span class="text-text">+{change.added} / -{change.removed} files:</span>
				{/if}
				{change.summary}
			</span>
		{/if}
		{#if canUndo}
			<button type="button" class={TEXT_BUTTON} onclick={onundo}>
				<Icon name="undo" />
				Undo
			</button>
		{/if}
	</p>
{/if}
