<script lang="ts">
	import { onMount } from 'svelte';
	import { joinList } from './format.ts';
	import { SECONDARY } from './styles.ts';

	interface Props {
		id: string;
		feature: string;
		removals: string[];
		onconfirm: () => void;
		onkeep: () => void;
	}

	let { id, feature, removals, onconfirm, onkeep }: Props = $props();

	let first = $state<HTMLButtonElement>();

	onMount(() => first?.focus());
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	role="group"
	aria-labelledby="{id}-text"
	class="border-danger bg-surface mt-2 rounded-card border p-3"
	onkeydown={(event) => {
		if (event.key === 'Escape') {
			event.preventDefault();
			onkeep();
		}
	}}
>
	<p id="{id}-text" class="text-text text-small">
		Turning off {feature} also removes {joinList(removals)}, which {removals.length === 1 ? 'needs' : 'need'} it.
	</p>
	<div class="mt-3 flex flex-wrap gap-2">
		<button
			bind:this={first}
			type="button"
			class="{SECONDARY} border-danger text-danger hover:bg-raised"
			onclick={onconfirm}
		>
			Remove {removals.length + 1} features
		</button>
		<button type="button" class={SECONDARY} onclick={onkeep}>Keep {feature}</button>
	</div>
</div>
