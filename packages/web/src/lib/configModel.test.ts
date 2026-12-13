import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { FeatureId } from '@netrock/core';
import { computeStats } from '../../plugins/stats.ts';
import { buildPayload } from '../../plugins/templates.ts';
import { estimateFiles, presetSelection, resolveBackend } from './configModel.ts';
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
		['Standard plus File storage and Avatar uploads', [...standard, 'file-storage', 'avatars']],
		['Core and Audit trail', ['core', 'audit']]
	] as [string, FeatureId[]][])('%s is within 15 percent of the real count', (_label, ids) => {
		for (const frontend of [false, true]) {
			const estimate = estimateFiles(resolveBackend(ids), frontend, counts);
			const real = actual(ids, frontend);
			expect(estimate).toBeGreaterThan(0);
			// Templated files shared across features make far-from-Standard sets less exact

			expect(Math.abs(estimate - real) / real).toBeLessThan(0.15);
		}
	});

	it('is exact for presets', () => {
		expect(estimateFiles(resolveBackend(standard), true, counts)).toBe(
			counts.presetFiles.standard.frontend
		);
	});
});
