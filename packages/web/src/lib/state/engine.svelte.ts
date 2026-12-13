import { templateAssets } from 'virtual:template-assets';
import type {
	ListResult,
	PlainConfig,
	WorkerRequest,
	WorkerResponse,
	ZipConfig
} from '../engine/protocol.ts';

/** Worker lifecycle: `idle -> loading -> ready | error`. */
export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Download lifecycle. `preparing` means the click is queued until the templates load. */
export type DownloadState = 'idle' | 'preparing' | 'zipping' | 'done' | 'failed';

/** Debounce for list requests while the user is toggling. */
const LIST_DEBOUNCE_MS = 150;
/** How long the "Downloaded" state shows before returning to idle. */
const DONE_MS = 2500;
/** Object URLs stay alive this long so Safari can finish the download. */
const REVOKE_MS = 10_000;

interface Pending {
	resolve: (message: WorkerResponse) => void;
	reject: (error: Error) => void;
}

/**
 * Owns the generator worker: loading templates, exact file lists, file contents
 * and ZIP downloads. SSR-safe: nothing runs until `start()` is called from `onMount`.
 */
export class EngineState {
	status = $state<EngineStatus>('idle');
	/** Template download progress, 0 to 1. */
	progress = $state(0);
	error = $state<string | null>(null);
	/** Latest exact file list; older replies are dropped. */
	result = $state.raw<ListResult | null>(null);
	/** True while a list request is debounced or in flight. */
	listPending = $state(false);
	downloadState = $state<DownloadState>('idle');
	/** Size of the last downloaded ZIP in bytes. */
	lastZipBytes = $state<number | null>(null);

	/** Decompressed size of the template payload in bytes. */
	readonly templateBytes = templateAssets.jsonBytes + templateAssets.binBytes;

	#worker: Worker | null = null;
	#nextId = 0;
	#latestListId = 0;
	#listTimer: ReturnType<typeof setTimeout> | undefined;
	#queuedList: PlainConfig | null = null;
	#pending = new Map<number, Pending>();
	#readyWaiters: Pending[] = [];

	/** Creates the worker and starts loading templates. Safe to call repeatedly. */
	start(): void {
		if (this.#worker) return;
		if (typeof Worker === 'undefined') {
			this.#fail('This browser cannot run the generator');
			return;
		}
		this.status = 'loading';
		this.progress = 0;
		this.error = null;
		const worker = new Worker(new URL('../generator.worker.ts', import.meta.url), {
			type: 'module'
		});
		worker.onmessage = (event: MessageEvent<WorkerResponse>) => this.#onMessage(event.data);
		worker.onerror = (event) => this.#fail(event.message || 'The generator worker failed');
		worker.onmessageerror = () => this.#fail('The generator worker sent an unreadable message');
		this.#worker = worker;
		this.#post({
			type: 'load',
			jsonUrl: templateAssets.jsonUrl,
			binUrl: templateAssets.binUrl,
			totalBytes: this.templateBytes
		});
	}

	/** Restarts after an error. The queued list is requested again once the new worker is ready. */
	retry(): void {
		clearTimeout(this.#listTimer);
		this.#rejectPending('The generator restarted');
		this.#worker?.terminate();
		this.#worker = null;
		this.start();
	}

	/** Requests the exact file list for a configuration (debounced, latest wins). */
	requestList(config: PlainConfig): void {
		this.#queuedList = config;
		this.listPending = true;
		// Replies to anything posted before this call are stale from now on
		this.#latestListId = 0;
		if (this.status !== 'ready') return;
		clearTimeout(this.#listTimer);
		this.#listTimer = setTimeout(() => {
			const queued = this.#queuedList;
			if (!queued) return;
			const requestId = ++this.#nextId;
			this.#latestListId = requestId;
			this.#post({ type: 'list', requestId, config: $state.snapshot(queued) as PlainConfig });
		}, LIST_DEBOUNCE_MS);
	}

	/**
	 * Lists one configuration outside the debounced stream, for a diff baseline.
	 * Call only when the engine is ready.
	 */
	async listOnce(config: PlainConfig): Promise<ListResult> {
		const reply = await this.#request({
			type: 'list',
			requestId: ++this.#nextId,
			config: $state.snapshot(config) as PlainConfig,
			baseline: true
		});
		if (reply.type !== 'list') throw new Error('Unexpected reply');
		return reply;
	}

	/** Reads one file of the latest list result. `text` is null for binary files. */
	async readFile(path: string): Promise<{ text: string | null; size: number }> {
		const reply = await this.#request({ type: 'file', requestId: ++this.#nextId, path });
		if (reply.type !== 'file') throw new Error('Unexpected reply');
		return { text: reply.text, size: reply.size };
	}

	/**
	 * Builds the ZIP and saves it as `fileName`. A click before the templates are
	 * loaded is queued (`preparing`), never dropped.
	 *
	 * @returns true when the file was handed to the browser
	 */
	async download(config: ZipConfig, fileName: string): Promise<boolean> {
		if (this.downloadState === 'preparing' || this.downloadState === 'zipping') return false;
		try {
			if (this.status !== 'ready') {
				this.downloadState = 'preparing';
				if (this.status === 'error') this.retry();
				else this.start();
				await this.#whenReady();
			}
			this.downloadState = 'zipping';
			const reply = await this.#request({
				type: 'zip',
				requestId: ++this.#nextId,
				config: $state.snapshot(config) as ZipConfig
			});
			if (reply.type !== 'zip') throw new Error('Unexpected reply');
			saveFile(new Blob([reply.buffer], { type: 'application/zip' }), fileName);
			this.lastZipBytes = reply.bytes;
			this.downloadState = 'done';
			setTimeout(() => {
				if (this.downloadState === 'done') this.downloadState = 'idle';
			}, DONE_MS);
			return true;
		} catch {
			// A load error is shown through `status`; anything else is a failed build.
			this.downloadState = this.status === 'error' ? 'idle' : 'failed';
			return false;
		}
	}

	#post(message: WorkerRequest): void {
		this.#worker?.postMessage(message);
	}

	#request(message: Extract<WorkerRequest, { requestId: number }>): Promise<WorkerResponse> {
		return new Promise((resolve, reject) => {
			this.#pending.set(message.requestId, { resolve, reject });
			this.#post(message);
		});
	}

	#whenReady(): Promise<void> {
		if (this.status === 'ready') return Promise.resolve();
		if (this.status === 'error') return Promise.reject(new Error(this.error ?? 'Not ready'));
		return new Promise((resolve, reject) => {
			this.#readyWaiters.push({ resolve: () => resolve(), reject });
		});
	}

	#fail(message: string): void {
		this.status = 'error';
		this.error = message;
		this.listPending = false;
		clearTimeout(this.#listTimer);
		for (const waiter of this.#readyWaiters) waiter.reject(new Error(message));
		this.#readyWaiters = [];
		this.#rejectPending(message);
	}

	/** Settles every request still waiting on the worker, so no caller hangs. */
	#rejectPending(message: string): void {
		for (const pending of this.#pending.values()) pending.reject(new Error(message));
		this.#pending.clear();
	}

	#onMessage(message: WorkerResponse): void {
		switch (message.type) {
			case 'progress':
				this.progress = message.total > 0 ? Math.min(1, message.loaded / message.total) : 0;
				return;
			case 'ready':
				this.status = 'ready';
				this.progress = 1;
				for (const waiter of this.#readyWaiters) waiter.resolve(message);
				this.#readyWaiters = [];
				if (this.#queuedList) this.requestList(this.#queuedList);
				return;
			case 'list': {
				const once = this.#pending.get(message.requestId);
				if (once) {
					this.#pending.delete(message.requestId);
					once.resolve(message);
					return;
				}
				if (message.requestId !== this.#latestListId) return;
				this.result = message;
				this.listPending = false;
				return;
			}
			case 'error': {
				const pending =
					message.requestId === undefined ? undefined : this.#pending.get(message.requestId);
				if (pending && message.requestId !== undefined) {
					this.#pending.delete(message.requestId);
					pending.reject(new Error(message.message));
				} else if (message.requestId === this.#latestListId) {
					this.listPending = false;
				} else if (this.status === 'loading') {
					this.#fail(message.message);
				}
				return;
			}
			default: {
				const pending = this.#pending.get(message.requestId);
				if (!pending) return;
				this.#pending.delete(message.requestId);
				pending.resolve(message);
			}
		}
	}
}

/** Hands a blob to the browser as a download. */
function saveFile(blob: Blob, fileName: string): void {
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = fileName;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), REVOKE_MS);
}

/** The one engine instance shared by the page. */
export const engine = new EngineState();
