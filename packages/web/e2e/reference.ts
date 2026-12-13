import {
	generateProject,
	presets,
	registerAllManifests,
	resolveFeatures,
	type FeatureId
} from '@netrock/core';
import { createFsSource } from '@netrock/core/node';
import { fileURLToPath } from 'node:url';

registerAllManifests();
const source = createFsSource(fileURLToPath(new URL('../../../templates', import.meta.url)));

interface ReferenceConfig {
	name: string;
	preset: 'minimal' | 'standard' | 'full';
	frontend: boolean;
	basePort: number;
}

/** What `generateProject` writes for a preset, keyed by path: text as strings, binaries as bytes. */
export function referenceProject(config: ReferenceConfig): Map<string, string | Uint8Array> {
	const preset = presets.find((p) => p.id === config.preset);
	if (!preset) throw new Error(`Unknown preset ${config.preset}`);
	const features: FeatureId[] = [
		...preset.features,
		...(config.frontend ? ['frontend' as const] : [])
	];
	const options = new Map<FeatureId, Set<string>>();
	for (const [id, selected] of Object.entries(preset.featureOptions ?? {})) {
		options.set(id as FeatureId, new Set(selected));
	}
	const project = generateProject(
		{
			projectName: config.name,
			features: resolveFeatures(new Set(features)),
			featureOptions: options,
			basePort: config.basePort
		},
		source
	);
	const files = new Map<string, string | Uint8Array>();
	for (const file of project.files) files.set(file.path, file.content);
	for (const file of project.binaryFiles) files.set(file.path, file.data);
	return files;
}

/** Unix permission bits per entry, read from the ZIP central directory. */
export function zipModes(zip: Uint8Array): Map<string, number> {
	const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
	let end = zip.length - 22;
	while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
	if (end < 0) throw new Error('No end of central directory record');
	const count = view.getUint16(end + 10, true);
	let offset = view.getUint32(end + 16, true);
	const modes = new Map<string, number>();
	for (let i = 0; i < count; i++) {
		if (view.getUint32(offset, true) !== 0x02014b50) throw new Error('Bad central directory');
		const nameLength = view.getUint16(offset + 28, true);
		const extraLength = view.getUint16(offset + 30, true);
		const commentLength = view.getUint16(offset + 32, true);
		const attrs = view.getUint32(offset + 38, true);
		const name = new TextDecoder().decode(zip.subarray(offset + 46, offset + 46 + nameLength));
		modes.set(name, (attrs >>> 16) & 0o777);
		offset += 46 + nameLength + extraLength + commentLength;
	}
	return modes;
}
