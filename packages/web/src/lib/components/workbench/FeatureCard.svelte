<script lang="ts" module>
	export type FeatureCardState = 'off' | 'on' | 'auto' | 'required';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Feature } from '@netrock/core';
	import { featureProofs, proofUrl } from '#lib/content/proofs.ts';
	import Icon from '../shell/Icon.svelte';
	import { TEXT_BUTTON } from './styles.ts';

	interface Props {
		feature: Feature;
		status: FeatureCardState;
		/** Name of a selected feature that needs this one (auto-included only). */
		autoReason?: string;
		/** Names of non-core dependencies. */
		requires: string[];
		/** About how many files turning the feature on adds, dependencies included. */
		delta: number;
		/** About how many files the feature itself contributes, shown in the details when on. */
		ownFiles: number;
		netrockVersion: string;
		/** Called after the native checkbox changed; return the state the box must show. */
		ontoggle: () => boolean;
		/** Option list and cascade confirm. */
		children?: Snippet;
	}

	let {
		feature,
		status,
		autoReason,
		requires,
		delta,
		ownFiles,
		netrockVersion,
		ontoggle,
		children
	}: Props = $props();

	let expanded = $state(false);
	let id = $derived(`feature-${feature.id}`);
	/** The name labels the checkbox; everything else on the card describes it. */
	let describedBy = $derived(
		[
			`${id}-desc`,
			requires.length > 0 ? `${id}-requires` : '',
			status === 'off' && delta > 0 ? `${id}-delta` : '',
			status === 'auto' || status === 'required' ? `${id}-status` : ''
		]
			.filter(Boolean)
			.join(' ')
	);
	let proofs = $derived(featureProofs[feature.id] ?? []);
	/** Off: what turning it on adds, as on the badge. On: what the feature itself contributes. */
	let detailFiles = $derived(status === 'off' ? delta : ownFiles);
</script>

<div class="card border-border-control relative min-w-0 rounded-card border" data-state={status}>
	<label for={id} class="flex min-h-16 cursor-pointer gap-3 p-4 pb-2">
		<input
			{id}
			type="checkbox"
			class="sr-only"
			checked={status !== 'off'}
			aria-labelledby="{id}-name"
			aria-disabled={status === 'required' ? 'true' : undefined}
			aria-describedby={describedBy}
			onclick={(event) => {
				if (status === 'required') event.preventDefault();
			}}
			onchange={(event) => {
				event.currentTarget.checked = ontoggle();
			}}
		/>
		<span
			class="box mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-[4px] border"
			aria-hidden="true"
		>
			{#if status === 'on'}
				<Icon name="check" />
			{:else if status === 'auto'}
				<Icon name="link" />
			{:else if status === 'required'}
				<Icon name="lock" />
			{/if}
		</span>
		<span class="min-w-0 flex-1">
			<span class="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
				<span id="{id}-name" class="text-text min-w-0 text-[0.9375rem] font-semibold"
					>{feature.name}</span
				>
				{#if status === 'on' || status === 'auto'}
					<span class="badge-on text-accent-text shrink-0 font-mono text-xs sm:mt-0.5">On</span>
				{:else if status === 'off' && delta > 0}
					<span
						id="{id}-delta"
						class="text-text-muted shrink-0 font-mono text-xs whitespace-nowrap tabular-nums sm:mt-0.5"
						>about +{delta} files</span
					>
				{/if}
			</span>
			<span id="{id}-desc" class="text-text-secondary mt-1 block text-small">
				{feature.description}
			</span>
			{#if requires.length > 0}
				<span id="{id}-requires" class="text-text-muted mt-1 block text-caption"
						>Requires {requires.join(', ')}</span
					>
			{/if}
			{#if status === 'auto'}
				<span id="{id}-status" class="text-accent-text mt-1 flex items-center gap-1.5 text-caption">
					<Icon name="link" />
					Added because {autoReason} needs it
				</span>
			{:else if status === 'required'}
				<span id="{id}-status" class="text-text-muted mt-1 flex items-center gap-1.5 text-caption">
					<Icon name="lock" />
					Always included
					<span class="sr-only">Every project needs this.</span>
				</span>
			{/if}
		</span>
	</label>
	<div class="px-4 pb-3 pl-12">
		<button
			type="button"
			class={TEXT_BUTTON}
			aria-expanded={expanded}
			aria-controls="{id}-details"
			onclick={() => (expanded = !expanded)}
		>
			<Icon name={expanded ? 'chevron-down' : 'chevron-right'} />
			{expanded ? 'Hide details' : 'Details'}
		</button>
		<div id="{id}-details" hidden={!expanded} class="text-text-secondary mt-2 text-small">
			{#if feature.details}<p>{feature.details}</p>{/if}
			{#if proofs.length > 0}
				<p class="mt-2">
					<span class="text-text-muted">Proof:</span>
					{#each proofs as path, index (path)}
						<a
							href={proofUrl(path, netrockVersion)}
							rel="noreferrer"
							class="text-accent-text py-1 font-mono text-xs [overflow-wrap:anywhere] underline-offset-2 hover:underline"
							>{path}</a
						>{index < proofs.length - 1 ? ', ' : ''}
					{/each}
				</p>
			{/if}
			{#if detailFiles > 0}
				<p class="text-text-muted mt-2 font-mono text-xs tabular-nums">
					Adds about {detailFiles} files.
				</p>
			{/if}
		</div>
		{@render children?.()}
	</div>
</div>

<style>
	.card {
		transition:
			border-color var(--duration-state) var(--ease-enter),
			background-color var(--duration-state) var(--ease-enter);
	}

	@media (hover: hover) {
		.card:hover {
			background-color: var(--color-surface);
		}
	}

	.card:has(input:focus-visible) {
		outline: 2px solid var(--color-accent-hi);
		outline-offset: 2px;
	}

	.box {
		border-color: var(--color-border-control);
		color: var(--color-on-accent);
	}

	.card[data-state='on'] {
		border-color: var(--color-accent);
		background-color: var(--color-accent-tint);
	}

	.card[data-state='on'] .box {
		background-color: var(--color-accent);
		border-color: var(--color-accent);
	}

	.card[data-state='auto'] {
		border-style: dashed;
		border-color: var(--color-accent);
	}

	.card[data-state='auto'] .box {
		border-color: var(--color-accent);
		color: var(--color-accent-text);
	}

	.card[data-state='required'] .box {
		color: var(--color-text-muted);
	}

	.card[data-state='required'] label {
		cursor: default;
	}

	@media (forced-colors: active) {
		.card {
			border-color: CanvasText;
		}

		.card[data-state='on'],
		.card[data-state='auto'] {
			border: 2px solid Highlight;
		}

		.card[data-state='auto'] {
			border-style: dashed;
		}
	}
</style>
