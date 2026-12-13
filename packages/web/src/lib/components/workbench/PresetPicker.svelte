<script lang="ts" module>
	import type { PresetId } from '#lib/configModel.ts';

	/** A preset as shown in the picker. */
	export interface PresetView {
		id: PresetId;
		name: string;
		badge?: string;
		description: string;
		files: number;
	}
</script>

<script lang="ts">
	import { TEXT_BUTTON } from './styles.ts';

	interface Props {
		presets: PresetView[];
		value: PresetId | null;
		lastPreset: string;
		/**
		 * True in the 3-up row, where the description is a separate line. Below
		 * 1024px it is part of each radio's label and must not be read twice.
		 */
		describe: boolean;
		onselect: (id: PresetId) => void;
		onreset: () => void;
	}

	let { presets, value, lastPreset, describe, onselect, onreset }: Props = $props();

	let selected = $derived(presets.find((p) => p.id === value) ?? null);
</script>

<fieldset class="min-w-0">
	<legend class="text-text text-sm font-semibold">Start from a preset</legend>
	<div class="mt-2 grid gap-2 lg:mt-3 lg:grid-cols-3">
		{#each presets as preset (preset.id)}
			<label
				class="preset border-border-control hover:bg-raised relative flex min-h-14 min-w-0 cursor-pointer gap-3 rounded-card border p-3 transition-colors duration-(--duration-state) lg:min-h-16 lg:gap-1.5 lg:px-2 lg:py-2"
			>
				<input
					type="radio"
					name="preset"
					value={preset.id}
					checked={value === preset.id}
					aria-describedby={describe && value === preset.id ? 'preset-description' : undefined}
					class="sr-only"
					onchange={() => onselect(preset.id)}
				/>
				<span
					aria-hidden="true"
					class="radio-dot border-border-control mt-0.5 size-4 shrink-0 rounded-full border-2"
				></span>
				<span class="min-w-0 flex-1">
					<span class="flex flex-wrap items-center gap-x-2 gap-y-1">
						<span class="text-text text-sm font-semibold">{preset.name}</span>
						{#if preset.badge}
							<span
								class="badge bg-accent-tint text-accent-text rounded-control px-1.5 py-0.5 font-mono text-xs"
								>{preset.badge}</span
							>
						{/if}
					</span>
					<span class="text-text-secondary mt-0.5 block text-caption lg:hidden"
						>{preset.description}</span
					>
					<span
						class="text-text-muted mt-0.5 hidden font-mono text-xs whitespace-nowrap tabular-nums lg:block"
						>{preset.files} files</span
					>
				</span>
			</label>
		{/each}
	</div>
	{#if selected}
		<p id="preset-description" class="text-text-secondary mt-2 hidden text-caption lg:block">
			{selected.description}
		</p>
	{:else}
		<p class="text-text-secondary mt-2 flex flex-wrap items-center gap-x-2 text-caption">
			<span>Custom selection, based on {lastPreset}.</span>
			<button type="button" class={TEXT_BUTTON} onclick={onreset}>Reset to {lastPreset}</button>
		</p>
	{/if}
</fieldset>

<style>
	.preset:has(input:checked) {
		border-color: var(--color-accent);
		background-color: var(--color-accent-tint);
	}

	.preset:has(input:focus-visible) {
		outline: 2px solid var(--color-accent-hi);
		outline-offset: 2px;
	}

	.preset:has(input:checked) .radio-dot {
		border-color: var(--color-accent);
		border-width: 5px;
	}

	/* In the 3-up row the badge sits on the cell's top border so the cell stays one line */
	@media (min-width: 1024px) {
		.badge {
			position: absolute;
			top: -0.7rem;
			right: 0.5rem;
			padding-block: 0;
			line-height: 1.25rem;
			outline: 2px solid var(--color-surface);
		}
	}

	@media (forced-colors: active) {
		.preset {
			border-color: CanvasText;
		}

		.preset:has(input:checked) {
			border: 2px solid Highlight;
		}
	}
</style>
