import { tick } from 'svelte';
import {
	countByLayer,
	deriveNames,
	layers,
	type FeatureId,
	type LayerId,
	type NextStepsInput,
	type ProjectNames
} from '@netrock/core';
import { announcer } from '#lib/announce.svelte.ts';
import { getFeature, type PresetId } from '#lib/configModel.ts';
import type { ListResult, PlainConfig } from '#lib/engine/protocol.ts';
import { config } from '#lib/state/config.svelte.ts';
import { engine } from '#lib/state/engine.svelte.ts';
import { formatBytes, joinList } from './format.ts';

/** The last feature change as shown in the panel. Counts are null before the first exact list. */
export interface Change {
	added: number | null;
	removed: number | null;
	summary: string;
	undone: boolean;
}

/** One row of the Layer map. */
export interface LayerRow {
	id: LayerId;
	label: string;
	files: number;
	/** Change in the last feature change; 0 when unchanged. */
	delta: number;
}

/** The fields that block a download, in focus order. */
type InvalidField = 'project-name' | 'base-port' | 'superuser-email' | 'superuser-password';

interface Snapshot {
	paths: string[];
	names: ProjectNames;
}

interface PendingChange {
	/** Actions since the last exact list, oldest first. */
	summaries: string[];
	undone: boolean;
	/** Exact paths before the first of those actions, when known. */
	baseline: Snapshot | null;
	/** Configuration before the first action, listed on demand when `baseline` is unusable. */
	baselinePlain: PlainConfig | null;
}

/** "A on" / "A on, B off" / "3 changes". */
function summarize(summaries: string[]): string {
	return summaries.length > 2 ? `${summaries.length} changes` : summaries.join(', ');
}

export const PRESET_LABELS: Record<PresetId, string> = {
	minimal: 'Minimal',
	standard: 'Standard',
	full: 'Full'
};

function featureName(id: FeatureId): string {
	return getFeature(id)?.name ?? id;
}

/** Identifies what a file list depends on besides the name and port. */
function featureKey(plain: PlainConfig): string {
	const options = Object.entries(plain.options)
		.map(([id, ids]) => `${id}:${[...(ids ?? [])].sort().join(',')}`)
		.sort();
	return `${[...plain.features].sort().join(',')}|${options.join(';')}`;
}

/**
 * View state of the generator workbench: hydration, panel view, field error
 * timing, the last change diff, exact counts and the download action shared by
 * the panel and the mobile bar. Browser-only work happens in methods called
 * from components after mount.
 */
class WorkbenchState {
	/** True once the share link is applied and the page is interactive. */
	hydrated = $state(false);
	/** True when the share link had values that were reset. */
	notice = $state(false);
	/** Two columns from 1024px wide. */
	wide = $state(false);
	view = $state<'summary' | 'next'>('summary');
	tab = $state<'project' | 'files'>('project');
	filesOpen = $state(false);
	advancedOpen = $state(false);
	/** Field errors become visible after blur, 600ms idle or a download attempt. */
	reveal = $state({ name: false, port: false, superuser: false });
	/** Blocking message shown next to the Download button. */
	blockMessage = $state<string | null>(null);
	change = $state.raw<Change | null>(null);
	/** Files added by the last change, tagged in the tree. */
	added = $state.raw<ReadonlySet<string>>(new Set());
	layerRows = $state.raw<LayerRow[] | null>(null);
	/** The project as it was downloaded, for the panel's next steps. Later edits do not change it. */
	downloaded = $state.raw<NextStepsInput | null>(null);
	/** OS tab of the next steps, shared by the panel and the Run it section. */
	os = $state<'posix' | 'windows'>('posix');

	/** Feature key of the current configuration. */
	currentKey = $derived(featureKey(config.plain));

	#exactFiles = $state<number | null>(null);
	#resultKey = $state('');
	#requestedKey = '';
	#lastSignature = '';
	#requestedNames: ProjectNames = deriveNames('my-app');
	#requestedPlain: PlainConfig | null = null;
	#latest: Snapshot | null = null;
	#pending: PendingChange | null = null;
	#undoing = false;
	#announcedReady = false;

	/** File count: exact when the worker confirmed this feature set, else the estimate. */
	files = $derived.by(() => {
		if (this.#exactFiles !== null && this.#resultKey === this.currentKey) {
			return { files: this.#exactFiles, approx: false };
		}
		return config.estimate;
	});

	/** Number of features in the project (frontend included when on). */
	featureCount = $derived(config.resolved.size);

	/** "Standard" or "Custom". */
	presetLabel = $derived(config.presetId ? PRESET_LABELS[config.presetId] : 'Custom');

	/** "935 files" or "about 900 files". */
	filesText = $derived(`${this.files.approx ? 'about ' : ''}${this.files.files} files`);

	/** Sends the current configuration to the worker, recording feature changes for the diff. */
	requestList(plain: PlainConfig): void {
		const signature = JSON.stringify(plain);
		if (signature === this.#lastSignature) return;
		this.#lastSignature = signature;
		const key = featureKey(plain);
		if (this.#requestedKey !== '' && key !== this.#requestedKey) {
			const summary = config.lastAction ?? 'Selection changed';
			// Changes made before the worker replies are reported together against one baseline
			const earlier = this.#pending;
			this.#pending = earlier
				? { ...earlier, summaries: [...earlier.summaries, summary], undone: this.#undoing }
				: {
						summaries: [summary],
						undone: this.#undoing,
						baseline: this.#latest,
						baselinePlain: this.#requestedPlain
					};
			// Show the change (and its Undo) right away; the worker's reply fills in the counts
			this.change = {
				added: null,
				removed: null,
				summary: summarize(this.#pending.summaries),
				undone: this.#pending.undone
			};
		}
		this.#undoing = false;
		this.#requestedKey = key;
		this.#requestedNames = deriveNames(plain.name);
		this.#requestedPlain = plain;
		engine.requestList(plain);
	}

	/** Takes a worker list result. Results for a superseded request only refresh the tree. */
	onResult(result: ListResult): void {
		if (engine.listPending) return;
		const names = this.#requestedNames;
		const counts = countByLayer(result.paths, names);
		const deltas = new Map<LayerId, number>();
		const pending = this.#pending;
		this.#pending = null;

		if (pending) {
			const base = pending.baseline;
			if (base && base.names.pascalCase === names.pascalCase) {
				this.#applyDiff(base, result.paths, names, pending, deltas);
			} else {
				this.added = new Set();
				this.change = {
					added: null,
					removed: null,
					summary: summarize(pending.summaries),
					undone: pending.undone
				};
				// No exact list from before the change (templates were still loading, or the
				// name changed since): list the old configuration under the current name
				const plain = pending.baselinePlain;
				if (plain) {
					const paths = result.paths;
					engine
						.listOnce({ ...plain, name: this.#requestedPlain?.name ?? plain.name })
						.then((before) => {
							if (this.#latest?.paths !== paths) return;
							const rowDeltas = new Map<LayerId, number>();
							this.#applyDiff({ paths: before.paths, names }, paths, names, pending, rowDeltas);
							this.layerRows = (this.layerRows ?? []).map((row) => ({
								...row,
								delta: rowDeltas.get(row.id) ?? 0
							}));
						})
						.catch(() => {});
				}
			}
		} else if (this.#latest && this.#latest.names.pascalCase !== names.pascalCase) {
			// A rename changes every path; the diff starts over
			this.added = new Set();
		} else if (this.layerRows) {
			for (const row of this.layerRows) deltas.set(row.id, row.delta);
		}

		this.layerRows = layers.map((layer) => ({
			id: layer.id,
			label: layer.label,
			files: counts[layer.id],
			delta: deltas.get(layer.id) ?? 0
		}));
		this.#exactFiles = result.totalFiles;
		this.#resultKey = this.#requestedKey;
		this.#latest = { paths: result.paths, names };
	}

	/** Sets the last change and the tree's added tags from two exact lists. */
	#applyDiff(
		base: Snapshot,
		paths: string[],
		names: ProjectNames,
		pending: PendingChange,
		deltas: Map<LayerId, number>
	): void {
		const before = new Set(base.paths);
		const after = new Set(paths);
		const added = paths.filter((p) => !before.has(p));
		const removed = base.paths.filter((p) => !after.has(p));
		const counts = countByLayer(paths, names);
		const baseCounts = countByLayer(base.paths, base.names);
		for (const layer of layers) deltas.set(layer.id, counts[layer.id] - baseCounts[layer.id]);
		this.added = new Set(added);
		this.change = {
			added: added.length,
			removed: removed.length,
			summary: summarize(pending.summaries),
			undone: pending.undone
		};
	}

	/**
	 * Announces that the templates loaded, once. A load error needs no announcement:
	 * the panel shows it in a `role="alert"` next to the Download button.
	 */
	onEngineStatus(status: typeof engine.status): void {
		if (status === 'ready' && !this.#announcedReady) {
			this.#announcedReady = true;
			announcer.say('Templates loaded. Exact counts shown.');
		}
	}

	/** "{n} features, {files} files." evaluated when spoken. */
	countsText(): string {
		return `${this.featureCount} features, ${this.filesText}.`;
	}

	/**
	 * Toggles a feature and announces the result.
	 *
	 * @returns dependents that need confirmation before removal
	 */
	toggle(id: FeatureId): FeatureId[] {
		const before = new Set(config.resolved);
		const presetBefore = config.presetId;
		const { needsConfirm } = config.toggle(id);
		if (needsConfirm.length > 0) return needsConfirm;
		const on = config.resolved.has(id);
		const also = [...config.resolved].filter((f) => f !== id && !before.has(f)).map(featureName);
		const custom = presetBefore && !config.presetId ? ' Custom selection.' : '';
		announcer.say(
			() =>
				`${featureName(id)} ${on ? 'on' : 'off'}.${also.length ? ` Also turned on ${joinList(also)}.` : ''} ${this.countsText()}${custom}`
		);
		return [];
	}

	/** Removes a feature and its dependents, then announces it. */
	confirmRemove(id: FeatureId): void {
		const removed = config.confirmRemove(id).map(featureName);
		announcer.say(
			() =>
				`${featureName(id)} off.${removed.length ? ` Also removed ${joinList(removed)}.` : ''} ${this.countsText()}`
		);
	}

	applyPreset(id: PresetId): void {
		config.applyPreset(id);
		announcer.say(() => `${PRESET_LABELS[id]} preset. ${this.countsText()}`);
	}

	setFrontend(on: boolean): void {
		config.setFrontend(on);
		announcer.say(() => `${on ? 'API and SvelteKit frontend' : 'API only'}. ${this.countsText()}`);
	}

	/** Undoes the last change. The Undo button goes away, so focus moves to the change line. */
	async undo(): Promise<void> {
		if (!config.canUndo) return;
		this.#undoing = true;
		config.undo();
		this.change = this.change ? { ...this.change, undone: true } : null;
		announcer.say(() => `Undone. ${this.countsText()}`);
		await tick();
		document.getElementById('last-change')?.focus();
	}

	/** The first field that blocks a download and its message, or null. */
	#firstInvalid(): { field: InvalidField; message: string } | null {
		if (config.nameError)
			return { field: 'project-name', message: 'Fix the project name to download.' };
		if (config.portError) return { field: 'base-port', message: 'Fix the base port to download.' };
		if (config.resolved.has('auth')) {
			if (config.superuserErrors.email) {
				return { field: 'superuser-email', message: 'Fix the dev superuser email to download.' };
			}
			if (config.superuserErrors.password) {
				return {
					field: 'superuser-password',
					message: 'Fix the dev superuser password to download.'
				};
			}
		}
		return null;
	}

	/** Clears the blocking message once its cause is fixed. */
	refreshBlock(): void {
		if (this.blockMessage) this.blockMessage = this.#firstInvalid()?.message ?? null;
	}

	/** Validates, builds the ZIP in the worker, saves it and shows the next steps. */
	async download(): Promise<void> {
		if (!this.hydrated) return;
		this.reveal = { name: true, port: true, superuser: true };
		const invalid = this.#firstInvalid();
		if (invalid) {
			// Spoken by the role="alert" message next to the button, not the live region
			this.blockMessage = invalid.message;
			if (invalid.field !== 'project-name') this.advancedOpen = true;
			if (this.wide) this.tab = 'project';
			await tick();
			const el = document.getElementById(invalid.field);
			el?.focus();
			el?.scrollIntoView({ block: 'center' });
			return;
		}
		this.blockMessage = null;
		const kebab = config.names.kebabCase;
		const downloaded: NextStepsInput = {
			names: config.names,
			ports: config.ports,
			features: new Set(config.resolved),
			superuserEmail: config.superuser.email
		};
		announcer.say(`Building ${kebab}.zip.`);
		const ok = await engine.download(config.zipConfig(), `${kebab}.zip`);
		if (!ok) return;
		this.downloaded = downloaded;
		const size = engine.lastZipBytes === null ? '' : `, ${formatBytes(engine.lastZipBytes)}`;
		announcer.say(() => `${kebab}.zip downloaded, ${this.files.files} files${size}.`);
		this.view = 'next';
		if (this.wide) this.tab = 'project';
		await tick();
		const heading = document.getElementById('next-steps-title');
		heading?.focus({ preventScroll: true });
		heading?.scrollIntoView({ block: 'start' });
	}
}

/** The one workbench view state. */
export const workbench = new WorkbenchState();
