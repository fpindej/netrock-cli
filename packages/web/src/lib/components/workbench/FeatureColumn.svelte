<script lang="ts">
	import { tick } from 'svelte';
	import { stats } from 'virtual:stats';
	import {
		featureDefinitions,
		type Feature,
		type FeatureGroup as Group,
		type FeatureId
	} from '@netrock/core';
	import { getFeature } from '#lib/configModel.ts';
	import { config } from '#lib/state/config.svelte.ts';
	import ArchitectureToggle from './ArchitectureToggle.svelte';
	import CascadeConfirm from './CascadeConfirm.svelte';
	import FeatureCard, { type FeatureCardState } from './FeatureCard.svelte';
	import FeatureGroup from './FeatureGroup.svelte';
	import NoteCallout from './NoteCallout.svelte';
	import OptionList from './OptionList.svelte';
	import { workbench } from './workbench.svelte.ts';

	const GROUPS: { label: string; group: Group }[] = [
		{ label: 'Foundation', group: 'core' },
		{ label: 'Auth add-ons', group: 'authentication' },
		{ label: 'Infrastructure', group: 'infrastructure' },
		{ label: 'Developer tooling', group: 'tooling' }
	];

	const groups = GROUPS.map((g) => ({
		...g,
		features: featureDefinitions.filter((f) => f.group === g.group)
	}));

	let confirming = $state<{ id: FeatureId; removals: FeatureId[] } | null>(null);
	let variant = $derived(config.frontend ? ('frontend' as const) : ('api' as const));

	function name(id: FeatureId): string {
		return getFeature(id)?.name ?? id;
	}

	function stateOf(feature: Feature): FeatureCardState {
		if (feature.required) return 'required';
		if (config.selected.includes(feature.id)) return 'on';
		if (config.resolved.has(feature.id)) return 'auto';
		return 'off';
	}

	function requiresOf(feature: Feature): string[] {
		return feature.dependencies.filter((d) => d !== 'core').map(name);
	}

	function focusFeature(id: FeatureId) {
		const el = document.getElementById(`feature-${id}`);
		el?.focus();
		el?.scrollIntoView({ block: 'nearest' });
	}

	function toggle(id: FeatureId): boolean {
		const needs = workbench.toggle(id);
		if (needs.length > 0) {
			confirming = { id, removals: needs };
			return true;
		}
		confirming = null;
		return config.resolved.has(id);
	}

	async function resolveConfirm(remove: boolean) {
		if (!confirming) return;
		const { id } = confirming;
		if (remove) workbench.confirmRemove(id);
		confirming = null;
		await tick();
		focusFeature(id);
	}

	async function addFromNote(id: FeatureId) {
		workbench.toggle(id);
		await tick();
		focusFeature(id);
	}
</script>

<div class="flex min-w-0 flex-col gap-10">
	<ArchitectureToggle value={config.frontend} onchange={(on) => workbench.setFrontend(on)} />

	{#each groups as group (group.group)}
		{@const on = group.features.filter((f) => config.resolved.has(f.id)).length}
		<FeatureGroup label={group.label} onCount="{on} of {group.features.length} on">
			{#each group.features as feature (feature.id)}
				{@const state = stateOf(feature)}
				{@const reasons = state === 'auto' ? config.autoReasons(feature.id) : []}
				<FeatureCard
					{feature}
					status={state}
					autoReason={reasons[0]}
					requires={requiresOf(feature)}
					delta={stats.featureDelta[feature.id][variant]}
					netrockVersion={stats.netrockVersion}
					ontoggle={() => toggle(feature.id)}
				>
					{#if feature.options && config.resolved.has(feature.id)}
						<div class="mt-3">
							<OptionList
								idPrefix="option-{feature.id}"
								options={feature.options}
								selected={config.optionsFor(feature.id)}
								ontoggle={(option) => config.toggleOption(feature.id, option)}
								onall={() => config.setAllOptions(feature.id, true)}
								onnone={() => config.setAllOptions(feature.id, false)}
							/>
						</div>
					{/if}
					{#if confirming?.id === feature.id}
						<CascadeConfirm
							id="confirm-{feature.id}"
							feature={feature.name}
							removals={confirming.removals.map(name)}
							onconfirm={() => resolveConfirm(true)}
							onkeep={() => resolveConfirm(false)}
						/>
					{/if}
				</FeatureCard>
			{/each}
		</FeatureGroup>
	{/each}

	{#if config.notes.length > 0}
		<div class="flex flex-col gap-3">
			{#each config.notes as note (note.id)}
				{@const action = note.action}
				<NoteCallout {note} onaction={action ? () => addFromNote(action.addFeature) : undefined} />
			{/each}
		</div>
	{/if}
</div>
