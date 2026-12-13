/** Quiet period before a message is spoken; later messages replace earlier ones. */
const DEBOUNCE_MS = 600;
/** The region is cleared after this long so the same message can be spoken again later. */
const CLEAR_MS = 5000;

/** A message, or a function evaluated when the debounce ends (so counts are current). */
export type Announcement = string | (() => string);

/**
 * The polite live region's content. SSR-safe: timers start only when
 * `say` is called, which happens in event handlers.
 */
class Announcer {
	text = $state('');
	/**
	 * Which region speaks. A modal dialog makes the rest of the page inert, so
	 * while one is open its own region takes over from the layout's.
	 */
	scope = $state<'page' | 'dialog'>('page');

	#last = '';
	#timer: ReturnType<typeof setTimeout> | undefined;
	#clearTimer: ReturnType<typeof setTimeout> | undefined;

	/** Hands speaking to another region; a message already shown is not repeated there. */
	setScope(scope: 'page' | 'dialog'): void {
		this.scope = scope;
		this.text = '';
		this.#last = '';
	}

	/** Queues a message; consecutive duplicates are dropped. */
	say(message: Announcement): void {
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => {
			const text = typeof message === 'function' ? message() : message;
			if (!text || text === this.#last) return;
			this.#last = text;
			this.text = text;
			clearTimeout(this.#clearTimer);
			this.#clearTimer = setTimeout(() => {
				this.text = '';
				this.#last = '';
			}, CLEAR_MS);
		}, DEBOUNCE_MS);
	}
}

/** The one announcer, rendered by `LiveAnnouncer` in the layout and in the Files dialog. */
export const announcer = new Announcer();
