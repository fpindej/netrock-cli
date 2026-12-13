export { resolveFeatures, getCascadeRemovals } from './graph/resolver.js';
export { processTemplate, removeDanglingJsonCommas } from './engine/processor.js';
export { generateProject } from './engine/generator.js';
export {
	deriveNames,
	validateProjectName,
	substituteNamespace,
	substitutePathNamespace,
	MAX_PROJECT_NAME_LENGTH,
	RESERVED_PROJECT_NAMES
} from './engine/naming.js';
export {
	resolvePorts,
	validateBasePort,
	substitutePlaceholders,
	DEFAULT_BASE_PORT,
	MIN_BASE_PORT,
	MAX_BASE_PORT,
	DEFAULT_SUPERUSER
} from './engine/placeholders.js';
export { generateJwtSecret, generateEncryptionKey } from './engine/secrets.js';
export { presets } from './presets/index.js';
export { registerManifest, getManifests, getManifest } from './features/manifest.js';
export { registerAllManifests } from './manifests/index.js';
export { featureDefinitions } from './features/definitions.js';
export { computeNotes } from './features/notes.js';
export { getNextSteps } from './engine/next-steps.js';
export { getLayer, countByLayer, layers } from './engine/layers.js';
export { NETROCK_VERSION } from './version.js';

export type {
	Feature,
	FeatureId,
	FeatureGraph,
	FeatureGroup,
	FeatureOption
} from './features/types.js';
export type { FeatureManifest, TemplateEntry } from './features/manifest.js';
export type {
	GeneratorConfig,
	GeneratedFile,
	BinaryFile,
	GeneratedProject,
	TemplateSource
} from './engine/types.js';
export type { Preset } from './presets/types.js';
export type { ProjectNames } from './engine/naming.js';
export type { FeatureNote } from './features/notes.js';
export type {
	NextSteps,
	NextStepsInput,
	NextStep,
	Prerequisite,
	LocalUrl
} from './engine/next-steps.js';
export type { LayerId } from './engine/layers.js';
export type { ProjectPorts, Superuser, PlaceholderValues } from './engine/placeholders.js';
