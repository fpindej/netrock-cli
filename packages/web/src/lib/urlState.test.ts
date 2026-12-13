import { describe, expect, it } from 'vitest';
import { resolveFeatures, type FeatureId } from '@netrock/core';
import {
	defaultConfig,
	matchPreset,
	presetSelection,
	resolveBackend,
	type Config,
	type PresetId
} from './configModel.ts';
import { decodeConfig, encodeConfig } from './urlState.ts';

function config(overrides: Partial<Config> = {}): Config {
	return { ...defaultConfig(), ...overrides };
}

function preset(id: PresetId, frontend: boolean): Config {
	return config({ ...presetSelection(id), frontend });
}

/** Comparable view of a config (the superuser is never encoded). */
function view(c: Config) {
	const resolved = resolveBackend(c.selected);
	return {
		name: c.name,
		basePort: c.basePort,
		frontend: c.frontend,
		resolved: [...resolved].sort(),
		preset: matchPreset(c),
		options: [...resolved]
			.filter((id) => c.options.has(id))
			.map((id) => [id, [...(c.options.get(id) ?? [])].sort()])
	};
}

function roundTrip(c: Config) {
	const qs = encodeConfig(c);
	const decoded = decodeConfig(qs);
	expect(decoded.notice).toBe(false);
	expect(view(decoded.config)).toEqual(view(c));
	return qs;
}

describe('encodeConfig', () => {
	it('encodes the default config as a bare URL', () => {
		expect(encodeConfig(defaultConfig())).toBe('');
	});

	it('always writes frontend for non-default configs', () => {
		expect(encodeConfig(preset('standard', false))).toBe('preset=standard&frontend=0');
		expect(encodeConfig(preset('minimal', true))).toBe('preset=minimal&frontend=1');
	});

	it('writes custom selections as a feature list without required features', () => {
		const c = config({ selected: ['core', 'auth', 'jobs', 'aspire'], frontend: false });
		expect(encodeConfig(c)).toBe('features=auth,jobs&frontend=0');
	});

	it('writes name, options and port', () => {
		const c = config({
			name: 'acme-shop',
			basePort: 14000,
			selected: ['core', 'auth', 'oauth', 'aspire'],
			options: new Map([['oauth', new Set(['google', 'github'])]])
		});
		expect(encodeConfig(c)).toBe(
			'name=acme-shop&features=auth,oauth&opts.oauth=google,github&port=14000&frontend=1'
		);
	});

	it('escapes names with spaces', () => {
		expect(encodeConfig(config({ name: 'Acme Shop' }))).toBe(
			'name=Acme%20Shop&preset=standard&frontend=1'
		);
	});
});

describe('round trips', () => {
	it.each([
		['default', defaultConfig()],
		['API only', preset('standard', false)],
		['minimal + frontend', preset('minimal', true)],
		['minimal API only', preset('minimal', false)],
		['standard + frontend, named', config({ name: 'acme' })],
		['full + frontend', preset('full', true)],
		['full API only', preset('full', false)],
		['custom features', config({ selected: ['core', 'aspire', 'audit', 'file-storage'] })],
		[
			'custom options on full',
			config({
				...presetSelection('full'),
				options: new Map([['oauth', new Set(['google'])]])
			})
		],
		['port', config({ basePort: 20000 })],
		['name with dots', config({ name: 'Acme.Shop_v2' })]
	])('%s', (_label, c) => {
		roundTrip(c);
	});
});

describe('decodeConfig', () => {
	it('defaults to Standard with the frontend for an empty query', () => {
		const { config: c, notice } = decodeConfig('');
		expect(notice).toBe(false);
		expect(view(c)).toEqual(view(defaultConfig()));
		expect(view(decodeConfig('?utm_source=x').config)).toEqual(view(defaultConfig()));
	});

	it('keeps legacy links meaning what they meant', () => {
		const full = decodeConfig('?preset=full').config;
		expect(matchPreset(full)).toBe('full');
		expect(full.frontend).toBe(false);

		const standard = decodeConfig('?preset=standard&frontend=1').config;
		expect(matchPreset(standard)).toBe('standard');
		expect(standard.frontend).toBe(true);

		const custom = decodeConfig('?features=auth,jobs').config;
		expect(custom.frontend).toBe(false);
		expect(matchPreset(custom)).toBeNull();
		expect([...resolveBackend(custom.selected)].sort()).toEqual(
			[...resolveFeatures(new Set<FeatureId>(['auth', 'jobs']))].sort()
		);

		const named = decodeConfig('?name=acme&preset=standard&frontend=1').config;
		expect(named.name).toBe('acme');
		expect(named.frontend).toBe(true);
	});

	it('treats a name-only link as a legacy Standard API-only link', () => {
		const c = decodeConfig('?name=acme').config;
		expect(c.name).toBe('acme');
		expect(matchPreset(c)).toBe('standard');
		expect(c.frontend).toBe(false);
	});

	it('applies option overrides on top of a preset', () => {
		const c = decodeConfig('?preset=full&opts.oauth=google').config;
		expect([...(c.options.get('oauth') ?? [])]).toEqual(['google']);
		expect(matchPreset(c)).toBeNull();
	});

	it('decodes old resolved feature lists, frontend included', () => {
		const c = decodeConfig('?features=core,email,auth,frontend').config;
		expect(c.selected).not.toContain('frontend');
		expect(c.frontend).toBe(false);
	});

	it.each([
		['unknown preset', '?preset=huge', (c: Config) => expect(matchPreset(c)).toBe('standard')],
		[
			'unknown feature',
			'?features=auth,teleport',
			(c: Config) => expect(c.selected).toContain('auth')
		],
		[
			'unknown option',
			'?preset=full&opts.oauth=google,myspace',
			(c: Config) => expect([...(c.options.get('oauth') ?? [])]).toEqual(['google'])
		],
		['options on a feature without options', '?opts.core=x', () => {}],
		['port out of range', '?port=80', (c: Config) => expect(c.basePort).toBe(13000)],
		['port not a number', '?port=13e3', (c: Config) => expect(c.basePort).toBe(13000)],
		['reserved name', '?name=Program', (c: Config) => expect(c.name).toBe('my-app')],
		['invalid name', '?name=1abc', (c: Config) => expect(c.name).toBe('my-app')],
		['invalid frontend value', '?frontend=yes', (c: Config) => expect(c.frontend).toBe(false)]
	])('resets %s with a notice', (_label, qs, check) => {
		const { config: c, notice } = decodeConfig(qs);
		expect(notice).toBe(true);
		check(c);
	});

	it('accepts a valid port and name', () => {
		const { config: c, notice } = decodeConfig('?port=14000&name=Acme%20Shop');
		expect(notice).toBe(false);
		expect(c.basePort).toBe(14000);
		expect(c.name).toBe('Acme Shop');
	});
});

describe('privacy', () => {
	it('never encodes the superuser', () => {
		const superuser = { email: 'owner@secret.dev', password: 'Hunter2Secret' };
		const configs = [
			config({ superuser }),
			config({ superuser, name: 'acme', basePort: 15000 }),
			config({ ...presetSelection('full'), frontend: false, superuser })
		];
		for (const c of configs) {
			const qs = encodeConfig(c);
			expect(qs).not.toContain('superuser');
			expect(qs).not.toContain('@');
			expect(qs).not.toContain('secret');
			expect(qs).not.toContain('Hunter2Secret');
		}
	});
});
