import { DEFAULT_BASE_PORT, validateBasePort, validateProjectName } from '@netrock/core';
import {
	DEFAULT_NAME,
	DEFAULT_PRESET,
	FEATURE_IDS,
	defaultConfig,
	getFeature,
	isDefaultConfig,
	isPresetId,
	matchPreset,
	normalizeSelected,
	optionsDiffer,
	presetSelection,
	resolveBackend,
	effectiveOptions,
	REQUIRED_IDS,
	type Config
} from './configModel.ts';
import type { FeatureId } from '@netrock/core';

/**
 * Share-link codec. Keys: `name`, `preset`, `features`, `frontend`, `opts.<featureId>`
 * and `port`. Superuser values are never written.
 */

const KEYS = new Set(['name', 'preset', 'features', 'frontend', 'port']);

/** Result of decoding a query string. */
export interface DecodeResult {
	config: Config;
	/** True when some value was not recognized and fell back to a default. */
	notice: boolean;
}

/** Encodes a value, keeping commas readable. */
function encodeValue(value: string): string {
	return encodeURIComponent(value).replaceAll('%2C', ',');
}

/**
 * Encodes a configuration as a query string without the leading `?`.
 * A fully default configuration encodes to an empty string.
 */
export function encodeConfig(config: Config): string {
	if (isDefaultConfig(config)) return '';
	const params: [string, string][] = [];
	if (config.name !== DEFAULT_NAME) params.push(['name', config.name]);

	const preset = matchPreset(config);
	if (preset) {
		params.push(['preset', preset]);
	} else {
		const required = new Set(REQUIRED_IDS);
		const features = config.selected.filter((id) => !required.has(id));
		params.push(['features', features.join(',')]);
	}

	for (const id of resolveBackend(config.selected)) {
		if (getFeature(id)?.options && optionsDiffer(config, id)) {
			params.push([`opts.${id}`, [...effectiveOptions(config, id)].join(',')]);
		}
	}

	if (config.basePort !== DEFAULT_BASE_PORT) params.push(['port', String(config.basePort)]);
	params.push(['frontend', config.frontend ? '1' : '0']);
	return params.map(([key, value]) => `${key}=${encodeValue(value)}`).join('&');
}

/**
 * Decodes a query string (with or without `?`). Rules, compatible with links
 * made before the frontend default changed:
 * - no recognized key: defaults (Standard, frontend on)
 * - `frontend=1` / `frontend=0`: on / off; absent with other keys: off (legacy links)
 * - `preset` wins over `features`; neither means Standard
 * - unknown preset, feature, option, port or name: dropped or reset, with a notice
 */
export function decodeConfig(search: string): DecodeResult {
	const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
	const keys = [...params.keys()];
	const recognized = keys.some((key) => KEYS.has(key) || key.startsWith('opts.'));
	const config = defaultConfig();
	if (!recognized) return { config, notice: false };

	let notice = false;

	const frontend = params.get('frontend');
	config.frontend = frontend === '1';
	if (frontend !== null && frontend !== '0' && frontend !== '1') notice = true;

	const preset = params.get('preset');
	const features = params.get('features');
	if (preset !== null) {
		const id = isPresetId(preset) ? preset : DEFAULT_PRESET;
		if (id !== preset) notice = true;
		Object.assign(config, presetSelection(id));
	} else if (features !== null) {
		const ids = features.split(',').filter((id) => id !== '');
		const valid = ids.filter((id) => FEATURE_IDS.has(id)) as FeatureId[];
		if (valid.length !== ids.length) notice = true;
		config.selected = normalizeSelected(valid);
		config.options = new Map();
	}

	const resolved = resolveBackend(config.selected);
	for (const [key, value] of params) {
		if (!key.startsWith('opts.')) continue;
		const id = key.slice(5) as FeatureId;
		const feature = FEATURE_IDS.has(id) ? getFeature(id) : undefined;
		if (!feature?.options) {
			notice = true;
			continue;
		}
		if (!resolved.has(id)) continue;
		const known = new Set(feature.options.map((o) => o.id));
		const ids = value.split(',').filter((o) => o !== '');
		const valid = ids.filter((o) => known.has(o));
		if (valid.length !== ids.length) notice = true;
		config.options.set(id, new Set(valid));
	}

	const port = params.get('port');
	if (port !== null) {
		const value = /^\d+$/.test(port) ? Number(port) : NaN;
		if (validateBasePort(value) === null) config.basePort = value;
		else notice = true;
	}

	const name = params.get('name');
	if (name !== null) {
		if (validateProjectName(name) === null) config.name = name;
		else notice = true;
	}

	return { config, notice };
}

/** Delay before the address bar follows the configuration. */
const WRITE_DEBOUNCE_MS = 300;

let writer: ((url: string) => void) | null = null;
let writeTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Registers how the URL is replaced (the layout passes a SvelteKit shallow
 * `goto`). Without one, `history.replaceState` is used.
 */
export function setUrlWriter(write: (url: string) => void): void {
	writer = write;
}

/**
 * Replaces the current URL's query with `qs` after 300ms of quiet.
 * The only place that changes the address bar for generator state.
 */
export function writeUrl(qs: string): void {
	if (typeof window === 'undefined') return;
	clearTimeout(writeTimer);
	writeTimer = setTimeout(() => {
		const url = qs ? `${location.pathname}?${qs}` : location.pathname;
		if (url === `${location.pathname}${location.search}`) return;
		const target = url + location.hash;
		if (writer) writer(target);
		else history.replaceState(history.state, '', target);
	}, WRITE_DEBOUNCE_MS);
}
