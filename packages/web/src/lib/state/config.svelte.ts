import {
	computeNotes,
	deriveNames,
	getCascadeRemovals,
	resolveFeatures,
	resolvePorts,
	validateBasePort,
	validateProjectName,
	DEFAULT_BASE_PORT,
	type FeatureId,
	type FeatureNote,
	type ProjectNames,
	type ProjectPorts,
	type Superuser
} from '@netrock/core';
import { stats } from 'virtual:stats';
import {
	DEFAULT_NAME,
	DEFAULT_PRESET,
	defaultConfig,
	effectiveOptions,
	estimateFiles,
	ownDeltas,
	getFeature,
	matchPreset,
	normalizeSelected,
	presetSelection,
	resolveAll,
	resolveBackend,
	toPlainConfig,
	toZipConfig,
	type Config,
	type PresetId
} from '../configModel.ts';
import type { PlainConfig, ZipConfig } from '../engine/protocol.ts';

/** Files each feature adds on its own, from the build-time deltas. */
const OWN_DELTAS = ownDeltas(stats.featureDelta);

/** Per-field superuser validation errors. */
export interface SuperuserErrors {
	email: string | null;
	password: string | null;
}

/** File count for the current configuration; `approx` until the worker confirms. */
export interface FileEstimate {
	files: number;
	approx: boolean;
}

/** What undo restores: the feature selection, not the typed name, port or superuser. */
interface Snapshot {
	frontend: boolean;
	selected: FeatureId[];
	options: Map<FeatureId, Set<string>>;
	lastPresetId: PresetId;
	lastAction: string | null;
}

function featureName(id: FeatureId): string {
	return getFeature(id)?.name ?? id;
}

/** Validates the dev superuser against the generated project's Identity options. */
export function validateSuperuser(superuser: Superuser): SuperuserErrors {
	const rules = stats.passwordRules;
	const parts = superuser.email.split('@');
	const emailOk = parts.length === 2 && parts.every((p) => p.trim().length > 0);
	const password = superuser.password;
	const passwordOk =
		password.length >= rules.requiredLength &&
		(!rules.requireUppercase || /[A-Z]/.test(password)) &&
		(!rules.requireLowercase || /[a-z]/.test(password)) &&
		(!rules.requireDigit || /\d/.test(password)) &&
		(!rules.requireNonAlphanumeric || /[^A-Za-z0-9]/.test(password));
	const needs = [
		rules.requireUppercase && 'an uppercase letter',
		rules.requireLowercase && 'a lowercase letter',
		rules.requireDigit && 'a digit',
		rules.requireNonAlphanumeric && 'a symbol'
	].filter((x): x is string => typeof x === 'string');
	const list = needs.length > 1 ? `${needs.slice(0, -1).join(', ')} and ${needs.at(-1)}` : needs[0];
	return {
		email: emailOk ? null : 'Enter an email address with text on both sides of one @.',
		password: passwordOk
			? null
			: `Use at least ${rules.requiredLength} characters${list ? ` with ${list}` : ''}.`
	};
}

/**
 * The generator configuration: pure reactive state, SSR-safe (no browser APIs,
 * no side effects at import). Every mutating action takes an undo snapshot first.
 */
export class GeneratorConfigState {
	/** Raw name input. */
	name = $state(DEFAULT_NAME);
	/** Raw base port input (a string so partial input can be shown). */
	portText = $state(String(DEFAULT_BASE_PORT));
	frontend = $state(true);
	selected = $state<FeatureId[]>(presetSelection(DEFAULT_PRESET).selected);
	options = $state.raw<Map<FeatureId, Set<string>>>(new Map());
	superuser = $state<Superuser>(defaultConfig().superuser);
	/** Last preset applied, for "Custom selection, based on ...". */
	lastPresetId = $state<PresetId>(DEFAULT_PRESET);
	/** Short description of the last change, e.g. "Two-factor authentication on". */
	lastAction = $state<string | null>(null);

	#undo = $state.raw<Snapshot | null>(null);

	nameError = $derived(validateProjectName(this.name));
	portError = $derived(
		/^\d+$/.test(this.portText.trim())
			? validateBasePort(Number(this.portText.trim()))
			: validateBasePort(NaN)
	);
	/** The base port in effect: the input when valid, else the default. */
	basePort = $derived(this.portError ? DEFAULT_BASE_PORT : Number(this.portText.trim()));
	superuserErrors = $derived(validateSuperuser(this.superuser));

	/** Derived names: from the input when valid, else from `my-app`. */
	names: ProjectNames = $derived(deriveNames(this.nameError ? DEFAULT_NAME : this.name));
	ports: ProjectPorts = $derived(resolvePorts(this.basePort));

	/** The full configuration as plain values. */
	config: Config = $derived({
		name: this.nameError ? DEFAULT_NAME : this.name,
		basePort: this.basePort,
		frontend: this.frontend,
		selected: this.selected,
		options: this.options,
		superuser: this.superuser
	});

	/** All resolved features, `frontend` included when on. */
	resolved = $derived(resolveAll({ selected: this.selected, frontend: this.frontend }));
	/** Resolved backend features. */
	resolvedBackend = $derived(resolveBackend(this.selected));
	presetId = $derived(matchPreset({ selected: this.selected, options: this.options }));
	notes: FeatureNote[] = $derived(computeNotes(this.resolved));
	canUndo = $derived(this.#undo !== null);

	/** Build-time exact counts for presets, delta-based estimates otherwise. */
	estimate: FileEstimate = $derived.by(() => {
		const variant = this.frontend ? 'frontend' : 'api';
		if (this.presetId) return { files: stats.presetFiles[this.presetId][variant], approx: false };
		return {
			files: estimateFiles(this.resolvedBackend, this.frontend, stats, OWN_DELTAS),
			approx: true
		};
	});

	/**
	 * About how many files turning `id` on adds to the current selection,
	 * dependencies included. 0 when it is already on.
	 */
	addedFiles(id: FeatureId): number {
		if (this.resolvedBackend.has(id)) return 0;
		const next = resolveBackend([...this.resolvedBackend, id]);
		const estimate = (set: ReadonlySet<FeatureId>) =>
			estimateFiles(set, this.frontend, stats, OWN_DELTAS);
		return Math.max(0, estimate(next) - estimate(this.resolvedBackend));
	}

	/** About how many files `id` itself contributes, dependencies and dependents excluded. */
	ownFiles(id: FeatureId): number {
		return Math.max(0, OWN_DELTAS[id][this.frontend ? 'frontend' : 'api']);
	}

	/** Plain data for the worker's `list` message. */
	plain: PlainConfig = $derived(toPlainConfig(this.config));

	/** True when a feature is in the project only because another one needs it. */
	isAutoIncluded(id: FeatureId): boolean {
		return this.resolved.has(id) && !this.selected.includes(id) && id !== 'frontend';
	}

	/** Names of selected features that need `id`, in definition order. */
	autoReasons(id: FeatureId): string[] {
		return this.selected
			.filter((f) => f !== id && resolveFeatures(new Set([f])).has(id))
			.map(featureName);
	}

	/** Options in effect for a feature. */
	optionsFor(id: FeatureId): Set<string> {
		return effectiveOptions({ options: this.options }, id);
	}

	/** The `zip` message config, carrying the superuser. Call only when downloading. */
	zipConfig(): ZipConfig {
		return toZipConfig(this.config);
	}

	setName(value: string): void {
		this.name = value;
	}

	setPort(value: string): void {
		this.portText = value;
	}

	setSuperuser(value: Partial<Superuser>): void {
		this.superuser = { ...this.superuser, ...value };
	}

	setFrontend(on: boolean): void {
		if (on === this.frontend) return;
		this.#snapshot(on ? 'SvelteKit frontend on' : 'API only');
		this.frontend = on;
	}

	applyPreset(id: PresetId): void {
		if (this.presetId === id) return;
		const preset = presetSelection(id);
		this.#snapshot(`${id.charAt(0).toUpperCase()}${id.slice(1)} preset`);
		this.selected = preset.selected;
		this.options = preset.options;
		this.lastPresetId = id;
	}

	/**
	 * Turns a feature on or off. Turning off a feature that others need changes
	 * nothing and returns those dependents; call `confirmRemove` to go ahead.
	 */
	toggle(id: FeatureId): { needsConfirm: FeatureId[] } {
		const feature = getFeature(id);
		if (!feature || feature.required) return { needsConfirm: [] };
		if (id === 'frontend') {
			this.setFrontend(!this.frontend);
			return { needsConfirm: [] };
		}
		if (this.resolvedBackend.has(id)) {
			const dependents = [...getCascadeRemovals(id, this.resolvedBackend)];
			if (dependents.length > 0) return { needsConfirm: dependents };
			this.#snapshot(`${feature.name} off`);
			this.selected = this.selected.filter((f) => f !== id);
			this.#dropOptions([id]);
		} else {
			this.#snapshot(`${feature.name} on`);
			this.selected = normalizeSelected([...this.selected, id]);
		}
		return { needsConfirm: [] };
	}

	/** Removes a feature and every feature that depends on it. */
	confirmRemove(id: FeatureId): FeatureId[] {
		const removed = [...getCascadeRemovals(id, this.resolvedBackend)];
		const gone = new Set<FeatureId>([id, ...removed]);
		this.#snapshot(`${featureName(id)} off`);
		this.selected = this.selected.filter((f) => !gone.has(f));
		this.#dropOptions([...gone]);
		return removed;
	}

	toggleOption(featureId: FeatureId, optionId: string): void {
		const next = new Set(this.optionsFor(featureId));
		if (next.has(optionId)) next.delete(optionId);
		else next.add(optionId);
		this.#snapshot(`${featureName(featureId)} options changed`);
		this.options = new Map(this.options).set(featureId, next);
	}

	setAllOptions(featureId: FeatureId, all: boolean): void {
		const ids = getFeature(featureId)?.options?.map((o) => o.id) ?? [];
		const next = new Set(all ? ids : []);
		const current = this.optionsFor(featureId);
		if (next.size === current.size && [...next].every((o) => current.has(o))) return;
		this.#snapshot(`${featureName(featureId)} options changed`);
		this.options = new Map(this.options).set(featureId, next);
	}

	/** Applies a whole configuration, e.g. from a share link. Not undoable. */
	load(config: Config): void {
		this.name = config.name;
		this.portText = String(config.basePort);
		this.frontend = config.frontend;
		this.selected = normalizeSelected(config.selected);
		this.options = new Map(config.options);
		this.superuser = { ...config.superuser };
		this.lastPresetId = matchPreset(config) ?? DEFAULT_PRESET;
		this.lastAction = null;
		this.#undo = null;
	}

	/** Restores the selection before the last change (one level, no timeout). */
	undo(): void {
		const snapshot = this.#undo;
		if (!snapshot) return;
		this.frontend = snapshot.frontend;
		this.selected = snapshot.selected;
		this.options = snapshot.options;
		this.lastPresetId = snapshot.lastPresetId;
		this.lastAction = snapshot.lastAction;
		this.#undo = null;
	}

	/** Back to the bare-URL feature defaults (Standard, frontend on). Undoable. */
	reset(): void {
		this.#snapshot('Reset to defaults');
		const defaults = defaultConfig();
		this.frontend = defaults.frontend;
		this.selected = defaults.selected;
		this.options = defaults.options;
		this.lastPresetId = DEFAULT_PRESET;
	}

	#snapshot(action: string): void {
		this.#undo = {
			frontend: this.frontend,
			selected: [...this.selected],
			options: new Map([...this.options].map(([id, set]) => [id, new Set(set)])),
			lastPresetId: this.lastPresetId,
			lastAction: this.lastAction
		};
		this.lastAction = action;
	}

	#dropOptions(ids: FeatureId[]): void {
		const next = new Map(this.options);
		for (const id of ids) next.delete(id);
		this.options = next;
	}
}

/** The one configuration instance shared by the page. */
export const config = new GeneratorConfigState();
