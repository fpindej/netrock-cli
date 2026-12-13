<script lang="ts">
	import Icon from '../shell/Icon.svelte';
	import { TEXT_BUTTON } from './styles.ts';

	interface Props {
		/** Prefix for input ids, unique on the page. */
		idPrefix: string;
		options: { id: string; name: string }[];
		selected: Set<string>;
		ontoggle: (id: string) => void;
		onall: () => void;
		onnone: () => void;
	}

	let { idPrefix, options, selected, ontoggle, onall, onnone }: Props = $props();
</script>

<fieldset class="border-border-subtle min-w-0 rounded-control border px-3 pt-1 pb-3">
	<legend class="text-text px-1 text-sm font-semibold tabular-nums">
		Providers ({selected.size} of {options.length})
	</legend>
	<!-- Columns follow the card's width, not the viewport's: cards sit two abreast on wide screens -->
	<div class="@container">
		<div class="grid grid-cols-2 gap-x-2 @sm:grid-cols-3">
			{#each options as option (option.id)}
				<label
					for="{idPrefix}-{option.id}"
					class="text-text-secondary hover:text-text flex min-h-8 min-w-0 cursor-pointer items-center gap-2 text-sm pointer-coarse:min-h-11"
				>
					<input
						id="{idPrefix}-{option.id}"
						type="checkbox"
						checked={selected.has(option.id)}
						class="accent-accent size-4 shrink-0"
						onchange={(event) => {
							ontoggle(option.id);
							event.currentTarget.checked = selected.has(option.id);
						}}
					/>
					<span class="truncate">{option.name}</span>
				</label>
			{/each}
		</div>
	</div>
	<div class="mt-2 flex flex-wrap gap-x-3">
		<button type="button" class={TEXT_BUTTON} onclick={onall}>Select all</button>
		<button type="button" class={TEXT_BUTTON} onclick={onnone}>Select none</button>
	</div>
	{#if selected.size === 0}
		<p class="text-warning mt-2 flex items-start gap-1.5 text-caption">
			<Icon name="warning" class="mt-0.5" />
			No providers selected. External sign-in will be compiled out.
		</p>
	{/if}
</fieldset>
