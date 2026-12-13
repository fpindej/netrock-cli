<script lang="ts">
	import type { FeatureNote } from '@netrock/core';
	import Icon from '../shell/Icon.svelte';
	import { SECONDARY } from './styles.ts';

	interface Props {
		note: FeatureNote;
		onaction?: () => void;
	}

	let { note, onaction }: Props = $props();
</script>

<div class="border-border-subtle bg-surface flex min-w-0 gap-3 rounded-card border p-4">
	<Icon name="info" size={20} class="text-info mt-0.5" />
	<div class="min-w-0 flex-1">
		<p class="text-small">
			<strong class="text-text font-semibold">{note.title}</strong>
			{#if note.text}<span class="text-text-secondary">{note.text}</span>{/if}
		</p>
		{#if note.action && onaction}
			<button type="button" class="{SECONDARY} mt-3" onclick={onaction}>
				<Icon name="plus" />
				{note.action.label}
			</button>
		{/if}
	</div>
</div>
