/** Errors appear after this long without typing. */
const IDLE_MS = 600;

let pointerDown = false;
let tracking = false;

/** Tracks whether a pointer is pressed, so a blur caused by a click can wait for it. */
function trackPointer(): void {
	if (tracking || typeof document === 'undefined') return;
	tracking = true;
	document.addEventListener('pointerdown', () => (pointerDown = true), true);
	document.addEventListener('pointerup', () => (pointerDown = false), true);
	document.addEventListener('pointercancel', () => (pointerDown = false), true);
}

/**
 * Timing for field errors: never mid-keystroke, shown after blur or 600ms idle.
 * A blur caused by pressing a button reveals the error only after the click,
 * so the layout does not shift under the pointer and swallow the click.
 *
 * @param reveal - called when the error should become visible
 * @returns handlers for the input's `input` and `blur` events, and a cleanup
 */
export function idleReveal(reveal: () => void): {
	oninput: () => void;
	onblur: () => void;
	destroy: () => void;
} {
	let timer: ReturnType<typeof setTimeout> | undefined;
	return {
		oninput() {
			trackPointer();
			clearTimeout(timer);
			timer = setTimeout(reveal, IDLE_MS);
		},
		onblur() {
			clearTimeout(timer);
			if (!pointerDown) {
				reveal();
				return;
			}
			const later = () => {
				timer = setTimeout(reveal, 0);
			};
			document.addEventListener('pointerup', later, { once: true, capture: true });
			document.addEventListener('pointercancel', later, { once: true, capture: true });
		},
		destroy() {
			clearTimeout(timer);
		}
	};
}
