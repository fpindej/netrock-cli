import type { FeatureId, Superuser } from '@netrock/core';

/**
 * Generator configuration as plain data, safe to post to the worker
 * (arrays and records, never Sets or Maps).
 */
export interface PlainConfig {
	/** Raw project name; must pass `validateProjectName`. */
	name: string;
	basePort: number;
	/** Selected features, `frontend` included when it is on. The worker resolves dependencies. */
	features: FeatureId[];
	/** Selected option ids per feature; features left out use their defaults. */
	options: Partial<Record<FeatureId, string[]>>;
}

/** Configuration for building the ZIP: the only message that carries the superuser. */
export interface ZipConfig extends PlainConfig {
	superuser: Superuser;
}

/** The shape of the hashed `templates.<hash>.json` asset. */
export interface TemplatePayload {
	version: string;
	/** Text templates by path. */
	text: Record<string, string>;
	/** Binary templates by path: `[offset, length]` into `templates-bin.<hash>.bin`. */
	bin: Record<string, [number, number]>;
}

/** The exact file list of a configuration. */
export interface ListResult {
	requestId: number;
	/** Output paths (namespace substituted), sorted. */
	paths: string[];
	/** Byte size of each file, aligned with `paths`. */
	sizes: number[];
	totalFiles: number;
	/** Estimated size of the ZIP in bytes. */
	approxZipBytes: number;
	/** Paths added since the previous list result; empty on the first result. */
	added: string[];
	/** Paths removed since the previous list result; empty on the first result. */
	removed: string[];
}

export type WorkerRequest =
	| { type: 'load'; jsonUrl: string; binUrl: string; totalBytes: number }
	/** `baseline` lists without replacing the files the viewer reads or the running diff. */
	| { type: 'list'; requestId: number; config: PlainConfig; baseline?: boolean }
	| { type: 'file'; requestId: number; path: string }
	| { type: 'zip'; requestId: number; config: ZipConfig };

export type WorkerResponse =
	| { type: 'progress'; loaded: number; total: number }
	| { type: 'ready' }
	| { type: 'error'; message: string; requestId?: number }
	| ({ type: 'list' } & ListResult)
	| { type: 'file'; requestId: number; path: string; text: string | null; size: number }
	| { type: 'zip'; requestId: number; buffer: ArrayBuffer; bytes: number };
