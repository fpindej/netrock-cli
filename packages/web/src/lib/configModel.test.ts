import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { featureDefinitions, type FeatureId } from '@netrock/core';
import { computeStats } from '../../plugins/stats.ts';
import { buildPayload } from '../../plugins/templates.ts';
import { estimateFiles, ownDeltas, presetSelection, resolveBackend } from './configModel.ts';
import { buildProject, createPayloadSource } from './engine/project.ts';
import type { PlainConfig, TemplatePayload } from './engine/protocol.ts';

const templatesDir = fileURLToPath(new URL('../../../../templates', import.meta.url));
const built = buildPayload(templatesDir);
const source = createPayloadSource(
	JSON.parse(built.json.toString('utf-8')) as TemplatePayload,
	new Uint8Array(built.bin)
);
const config: PlainConfig = { name: 'my-app', basePort: 13000, features: [], options: {} };

describe('estimateFiles', () => {
	const counts = computeStats(templatesDir, '0.0.0');
	const actual = (ids: FeatureId[], frontend: boolean) =>
		buildProject(source, {
			...config,
			features: frontend ? [...ids, 'frontend'] : ids
		}).summary.totalFiles;
	const standard = presetSelection('standard').selected;

	it.each([
		['Standard minus Authentication', standard.filter((f) => f !== 'auth' && f !== 'admin')],
		['Standard minus Audit trail', standard.filter((f) => f !== 'audit' && f !== 'admin')],
		['Standard plus Avatar uploads', [...standard, 'avatars']],
		['Standard plus File storage and Avatar uploads', [...standard, 'file-storage', 'avatars']]
	] as [string, FeatureId[]][])('%s is within 15 percent of the real count', (_label, ids) => {
		for (const frontend of [false, true]) {
			const estimate = estimateFiles(resolveBackend(ids), frontend, counts);
			const real = actual(ids, frontend);
			expect(estimate).toBeGreaterThan(0);
			expect(Math.abs(estimate - real) / real).toBeLessThan(0.15);
		}
	});

	it('is exact for presets', () => {
		expect(estimateFiles(resolveBackend(standard), true, counts)).toBe(
			counts.presetFiles.standard.frontend
		);
	});
	describe('across every reachable feature set', () => {
		const own = ownDeltas(counts.featureDelta);
		const optional = featureDefinitions
			.filter((f) => !f.required && f.id !== 'frontend')
			.map((f) => f.id as FeatureId);
		const sets = new Map<string, Set<FeatureId>>();
		for (let mask = 0; mask < 1 << optional.length; mask++) {
			const set = resolveBackend(optional.filter((_, i) => mask & (1 << i)));
			sets.set([...set].sort().join(','), set);
		}
		const exact = new Map<string, number>();
		const real = (set: ReadonlySet<FeatureId>, frontend: boolean) => {
			const key = `${[...set].sort().join(',')}|${frontend}`;
			let files = exact.get(key);
			if (files === undefined) {
				files = actual([...set], frontend);
				exact.set(key, files);
			}
			return files;
		};

		it('stays close to the real count', { timeout: 60_000 }, () => {
			let totalError = 0;
			let configs = 0;
			for (const set of sets.values()) {
				for (const frontend of [false, true]) {
					const files = real(set, frontend);
					const error = Math.abs(estimateFiles(set, frontend, counts, own) - files);
					// Templated files shared across features make far-from-Standard sets less exact
					expect(error / files).toBeLessThan(0.25);
					totalError += error;
					configs++;
				}
			}
			expect(totalError / configs).toBeLessThan(5);
		});

		it('never hides a real file delta on a feature card', { timeout: 60_000 }, () => {
			for (const set of sets.values()) {
				for (const id of optional) {
					if (set.has(id)) continue;
					const next = resolveBackend([...set, id]);
					const delta = real(next, false) - real(set, false);
					const shown =
						estimateFiles(next, false, counts, own) - estimateFiles(set, false, counts, own);
					if (delta >= 5) expect(shown).toBeGreaterThan(0);
				}
			}
		});
	});
});
