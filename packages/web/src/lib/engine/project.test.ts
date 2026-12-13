import { fileURLToPath } from 'node:url';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { buildPayload } from '../../../plugins/templates.ts';
import {
	buildProject,
	createPayloadSource,
	createPathDiffer,
	estimateZipBytes,
	projectEntries,
	zipProject
} from './project.ts';
import type { PlainConfig, TemplatePayload } from './protocol.ts';

const templatesDir = fileURLToPath(new URL('../../../../../templates', import.meta.url));
const built = buildPayload(templatesDir);
const source = createPayloadSource(
	JSON.parse(built.json.toString('utf-8')) as TemplatePayload,
	new Uint8Array(built.bin)
);

const config: PlainConfig = {
	name: 'acme-shop',
	basePort: 14000,
	features: ['auth', 'jobs', 'audit', 'admin', 'claude', 'claude-skills', 'frontend'],
	options: {}
};
const superuser = { email: 'owner@acme.dev', password: 'Owner12345' };

/** Reads "version made by" and external attributes per entry from the ZIP central directory. */
function centralDirectory(zip: Uint8Array): Map<string, { os: number; attrs: number }> {
	const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
	let eocd = zip.length - 22;
	while (view.getUint32(eocd, true) !== 0x06054b50) eocd--;
	let offset = view.getUint32(eocd + 16, true);
	const entries = new Map<string, { os: number; attrs: number }>();
	while (view.getUint32(offset, true) === 0x02014b50) {
		const nameLength = view.getUint16(offset + 28, true);
		const extraLength = view.getUint16(offset + 30, true);
		const commentLength = view.getUint16(offset + 32, true);
		const name = strFromU8(zip.subarray(offset + 46, offset + 46 + nameLength));
		entries.set(name, { os: view.getUint8(offset + 5), attrs: view.getUint32(offset + 38, true) });
		offset += 46 + nameLength + extraLength + commentLength;
	}
	return entries;
}

describe('template payload', () => {
	it('round-trips text and binary templates', () => {
		expect(source.getFile('setup.sh')).toContain('step_title()');
		const binary = Object.keys(JSON.parse(built.json.toString('utf-8')).bin)[0];
		expect(binary).toBeDefined();
		expect(source.getBinaryFile(binary as string)?.length).toBeGreaterThan(0);
	});
});

describe('zipProject', async () => {
	const project = buildProject(source, config, superuser);
	const entries = projectEntries(project);
	const zip = await zipProject(entries, project.names.kebabCase);
	const files = unzipSync(zip);
	const directory = centralDirectory(zip);

	it('puts everything under one kebab-case root folder', () => {
		const names = Object.keys(files);
		expect(names.length).toBe(entries.length);
		expect(names.every((n) => n.startsWith('acme-shop/'))).toBe(true);
	});

	it('marks shell scripts executable for unzip', () => {
		expect(directory.get('acme-shop/setup.sh')).toEqual({ os: 3, attrs: (0o100755 << 16) >>> 0 });
		expect(directory.get('acme-shop/README.md')?.attrs).toBe(0);
	});

	it('applies the base port and the dev superuser', () => {
		const appsettings = strFromU8(
			files['acme-shop/src/backend/AcmeShop.WebApi/appsettings.Development.json'] as Uint8Array
		);
		expect(appsettings).toContain('owner@acme.dev');
		expect(appsettings).toContain('Owner12345');
		const all = Object.values(files)
			.map((f) => strFromU8(f))
			.join('\n');
		expect(all).toContain('14002');
		expect(all).not.toContain('{INIT_');
	});

	it('estimates the ZIP size within 20 percent', () => {
		const estimate = estimateZipBytes(entries, project.names.kebabCase);
		expect(Math.abs(estimate - zip.length) / zip.length).toBeLessThan(0.2);
	});
});

describe('createPathDiffer', () => {
	it('reports nothing on the first result', () => {
		expect(createPathDiffer()('App', ['a'])).toEqual({ added: [], removed: [] });
	});

	it('reports added and removed paths', () => {
		const diff = createPathDiffer();
		diff('App', ['a', 'b']);
		expect(diff('App', ['b', 'c'])).toEqual({ added: ['c'], removed: ['a'] });
	});

	it('resets on rename instead of reporting every file', () => {
		const diff = createPathDiffer();
		const paths = (name: string) =>
			projectEntries(buildProject(source, { ...config, name })).map((e) => e.path);
		diff('AcmeShop', paths('acme-shop'));
		expect(diff('OtherShop', paths('other-shop'))).toEqual({ added: [], removed: [] });
		expect(diff('OtherShop', paths('other-shop'))).toEqual({ added: [], removed: [] });
	});
});
