<script lang="ts">
	import type { LayerRow } from './workbench.svelte.ts';

	interface Props {
		rows: LayerRow[] | null;
		ready: boolean;
	}

	let { rows, ready }: Props = $props();

	let max = $derived(Math.max(1, ...(rows ?? []).map((r) => r.files)));
</script>

{#if ready && rows}
	<table class="layer-map w-full table-fixed border-collapse font-mono text-caption tabular-nums">
		<caption class="text-text-muted pb-2 text-left font-mono text-label uppercase"
			>Files per layer</caption
		>
		<thead class="text-text-muted text-xs">
			<tr>
				<th scope="col" class="w-[55%] pb-1 text-left font-normal sm:w-[44%]">Layer</th>
				<th scope="col" class="w-[22%] pb-1 pr-2 text-right font-normal sm:w-[24%]">Files</th>
				<th scope="col" class="pb-1 font-normal"><span class="sr-only">Share of files</span></th>
			</tr>
		</thead>
		<tbody>
			{#each rows as row (row.id)}
				<tr>
					<th scope="row" class="text-text-secondary py-0.5 pr-2 text-left align-top font-normal">
						{row.label}
					</th>
					<td class="text-text py-0.5 pr-2 text-right align-top whitespace-nowrap">
						{row.files}{#if row.delta !== 0}<span class="text-accent-text">
								{row.delta > 0 ? `+${row.delta}` : row.delta}</span
							>{/if}
					</td>
					<td class="py-0.5 align-top" aria-hidden="true">
						<span class="bar-track mt-1.5 block h-2 w-full">
							{#if row.files === 0}
								<span class="bar-empty block h-2 w-full rounded-sm"></span>
							{:else}
								<span
									class="bar block h-2 rounded-sm"
									class:bar-changed={row.delta !== 0}
									style:width="{Math.max(2, (row.files / max) * 100)}%"
								></span>
							{/if}
						</span>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{:else}
	<p class="text-text-muted text-caption">Layer map appears when the templates have loaded.</p>
{/if}

<style>
	.bar {
		background-color: var(--color-text-muted);
		transition: width var(--duration-state) var(--ease-enter);
	}

	.bar-changed {
		background-color: var(--color-accent);
	}

	.bar-empty {
		border: 1px dashed var(--color-border-control);
	}

	@media (forced-colors: active) {
		.bar,
		.bar-changed {
			background-color: CanvasText;
		}
	}
</style>
