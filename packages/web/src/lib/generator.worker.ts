/// <reference lib="webworker" />
import type { GeneratedProject, TemplateSource } from '@netrock/core';
import {
	buildProject,
	createPayloadSource,
	createPathDiffer,
	estimateZipBytes,
	projectEntries,
	zipProject,
	type ProjectEntry
} from './engine/project.ts';
import type { TemplatePayload, WorkerRequest, WorkerResponse } from './engine/protocol.ts';

declare const self: DedicatedWorkerGlobalScope;

let source: TemplateSource | null = null;
const diff = createPathDiffer();
let lastEntries = new Map<string, ProjectEntry>();

function post(message: WorkerResponse, transfer: Transferable[] = []): void {
	self.postMessage(message, transfer);
}

/** Fetches a URL, reporting streamed progress against the expected decompressed total. */
async function fetchBytes(url: string, onChunk: (bytes: number) => void): Promise<Uint8Array> {
	const response = await fetch(url);
	if (!response.ok || !response.body) throw new Error(`${url}: HTTP ${response.status}`);
	const reader = response.body.getReader();
	const chunks: Uint8Array[] = [];
	let length = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
		length += value.length;
		onChunk(value.length);
	}
	const bytes = new Uint8Array(length);
	let offset = 0;
	for (const chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.length;
	}
	return bytes;
}

async function load(jsonUrl: string, binUrl: string, totalBytes: number): Promise<void> {
	let loaded = 0;
	const onChunk = (bytes: number) => {
		loaded += bytes;
		post({ type: 'progress', loaded, total: Math.max(totalBytes, loaded) });
	};
	const [json, bin] = await Promise.all([
		fetchBytes(jsonUrl, onChunk),
		fetchBytes(binUrl, onChunk)
	]);
	const payload = JSON.parse(new TextDecoder().decode(json)) as TemplatePayload;
	source = createPayloadSource(payload, bin);
	post({ type: 'ready' });
}

function requireSource(): TemplateSource {
	if (!source) throw new Error('Templates are not loaded');
	return source;
}

function rootOf(project: GeneratedProject): string {
	return project.names.kebabCase;
}

async function handle(message: WorkerRequest): Promise<void> {
	switch (message.type) {
		case 'load':
			await load(message.jsonUrl, message.binUrl, message.totalBytes);
			return;
		case 'list': {
			const project = buildProject(requireSource(), message.config);
			const entries = projectEntries(project);
			const paths = entries.map((e) => e.path);
			const { added, removed } = message.baseline
				? { added: [], removed: [] }
				: diff(project.names.pascalCase, paths);
			if (!message.baseline) lastEntries = new Map(entries.map((e) => [e.path, e]));
			post({
				type: 'list',
				requestId: message.requestId,
				paths,
				sizes: entries.map((e) => e.data.length),
				totalFiles: entries.length,
				approxZipBytes: estimateZipBytes(entries, rootOf(project)),
				added,
				removed
			});
			return;
		}
		case 'file': {
			const entry = lastEntries.get(message.path);
			post({
				type: 'file',
				requestId: message.requestId,
				path: message.path,
				text: entry && !entry.binary ? new TextDecoder().decode(entry.data) : null,
				size: entry?.data.length ?? 0
			});
			return;
		}
		case 'zip': {
			const { superuser, ...config } = message.config;
			const project = buildProject(requireSource(), config, superuser);
			const zipped = await zipProject(projectEntries(project), rootOf(project));
			const whole = zipped.byteOffset === 0 && zipped.byteLength === zipped.buffer.byteLength;
			const buffer = (whole ? zipped.buffer : zipped.slice().buffer) as ArrayBuffer;
			post({ type: 'zip', requestId: message.requestId, buffer, bytes: zipped.length }, [buffer]);
			return;
		}
	}
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
	const message = event.data;
	handle(message).catch((error: unknown) => {
		post({
			type: 'error',
			message: error instanceof Error ? error.message : String(error),
			requestId: 'requestId' in message ? message.requestId : undefined
		});
	});
};
