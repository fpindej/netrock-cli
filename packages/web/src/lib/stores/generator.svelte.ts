import {
	featureDefinitions,
	presets,
	type Feature,
	type FeatureGroup,
	type FeatureId
} from '@netrock/core';
import { isPresetId } from '#lib/configModel.ts';
import { config } from '#lib/state/config.svelte.ts';
import { engine } from '#lib/state/engine.svelte.ts';
import { encodeConfig, writeUrl } from '#lib/urlState.ts';

/**
 * Adapter that keeps the wizard components working on top of the config and
 * engine state. It goes away with the wizard.
 */

const GROUP_LABELS: Partial<Record<FeatureGroup, string>> = {
	core: 'Foundation',
	authentication: 'Auth add-ons',
	infrastructure: 'Infrastructure',
	tooling: 'Tooling'
};

/** Features with their own UI section instead of a card. */
const CUSTOM_SECTION_FEATURES = new Set<FeatureId>(['frontend', 'aspire']);

function groupFeatures(): { group: string; label: string; features: Feature[] }[] {
	const order: FeatureGroup[] = ['core', 'authentication', 'infrastructure', 'tooling'];
	return order.map((group) => ({
		group,
		label: GROUP_LABELS[group] ?? group,
		features: featureDefinitions.filter(
			(f) => f.group === group && !CUSTOM_SECTION_FEATURES.has(f.id)
		)
	}));
}

class WizardAdapter {
	groups = groupFeatures();
	presets = presets;
	definitions = featureDefinitions;

	get projectName(): string {
		return config.name;
	}
	set projectName(value: string) {
		config.setName(value);
	}

	isValidName = $derived(config.nameError === null);
	resolvedFeatures = $derived(config.resolved);
	featureCount = $derived(config.resolved.size);
	fileCount = $derived(engine.result?.totalFiles ?? config.estimate.files);
	filePaths = $derived(engine.result?.paths ?? []);
	activePresetId = $derived(config.presetId);
	isFrontendEnabled = $derived(config.frontend);
	notes = $derived(config.notes.map((n) => ({ title: n.title, message: n.text })));
	plainConfig = $derived(config.plain);

	syncToUrl(): void {
		writeUrl(encodeConfig(config.config));
	}

	isAutoEnabled(id: FeatureId): boolean {
		return config.isAutoIncluded(id);
	}

	toggleFrontend(): void {
		config.setFrontend(!config.frontend);
	}

	getSelectedOptions(id: FeatureId): Set<string> | undefined {
		return featureDefinitions.find((f) => f.id === id)?.options ? config.optionsFor(id) : undefined;
	}

	toggleOption(featureId: FeatureId, optionId: string): void {
		config.toggleOption(featureId, optionId);
	}

	setAllOptions(featureId: FeatureId, selectAll: boolean): void {
		config.setAllOptions(featureId, selectAll);
	}

	toggle(id: FeatureId): void {
		if (CUSTOM_SECTION_FEATURES.has(id)) return;
		if (config.toggle(id).needsConfirm.length > 0) config.confirmRemove(id);
	}

	applyPreset(id: string): void {
		if (isPresetId(id)) config.applyPreset(id);
	}

	download(): Promise<boolean> {
		return engine.download(config.zipConfig(), `${config.names.kebabCase}.zip`);
	}
}

export const generator = new WizardAdapter();
