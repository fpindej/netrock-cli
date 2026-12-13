/** Writes text to the clipboard; false when the API is missing or refuses. */
export async function copyText(text: string): Promise<boolean> {
	try {
		if (!navigator.clipboard) return false;
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}

/** Selects the text of an element so the user can copy it by hand. */
export function selectContents(element: HTMLElement): void {
	const selection = window.getSelection();
	if (!selection) return;
	const range = document.createRange();
	range.selectNodeContents(element);
	selection.removeAllRanges();
	selection.addRange(range);
}

/** How long a "Copied" label stays before reverting. */
export const COPIED_MS = 2000;
