/**
 * Comment marker patterns for conditional feature blocks.
 *
 * Supports C#, TypeScript, JSON (with comments), YAML, HTML/Svelte, and XML.
 * Each pattern matches a start marker, captures the feature ID, and has a
 * corresponding end marker.
 *
 * IDs can be plain feature IDs (`auth`) or colon-qualified option IDs (`oauth:google`).
 */
const MARKER_PATTERNS: { start: RegExp; end: RegExp }[] = [
	// C-style single line: // @feature <id>  ...  // @end
	{ start: /^\s*\/\/\s*@feature\s+(\S+)\s*$/, end: /^\s*\/\/\s*@end\s*$/ },
	// Hash comments (YAML, shell): # @feature <id>  ...  # @end
	{ start: /^\s*#\s*@feature\s+(\S+)\s*$/, end: /^\s*#\s*@end\s*$/ },
	// HTML/Svelte: <!-- @feature <id> -->  ...  <!-- @end -->
	{ start: /^\s*<!--\s*@feature\s+(\S+)\s*-->\s*$/, end: /^\s*<!--\s*@end\s*-->\s*$/ }
];

/**
 * Inline HTML-comment span inside a single line: `<!-- @feature <id> -->text<!-- @end -->`.
 * Spans do not nest; the text is kept (markers stripped) when the tag is enabled.
 * Lets a long Markdown table row gate one clause without duplicating the row.
 */
const INLINE_SPAN = /<!--\s*@feature\s+(\S+?)\s*-->([\s\S]*?)<!--\s*@end\s*-->/g;

/**
 * Processes template content by evaluating `@feature` conditional markers.
 *
 * Lines between `@feature <id>` and `@end` markers are included only if the
 * tag is in the enabled set. The marker lines themselves are always removed.
 * Inline `<!-- @feature <id> -->...<!-- @end -->` spans within a kept line are
 * resolved the same way.
 *
 * Tags can be plain feature IDs (`auth`, `oauth`) or colon-qualified option
 * selectors (`oauth:google`). Both use the same `@feature` / `@end` syntax.
 * Terms joined by `+` (`admin+frontend`, `jobs+!auth`) must all hold.
 *
 * @param content - The raw template file content
 * @param enabledTags - Feature IDs and option qualifiers (e.g., `oauth:google`)
 * @returns The processed content with markers resolved
 */
export function processTemplate(content: string, enabledTags: Set<string>): string {
	const lines = content.split('\n');
	const output: string[] = [];
	let skipDepth = 0;

	for (const line of lines) {
		const startMatch = matchStart(line);
		if (startMatch) {
			if (skipDepth > 0 || !isTagIncluded(startMatch, enabledTags)) {
				skipDepth++;
			}
			// Always strip the marker line
			continue;
		}

		const isEnd = matchEnd(line);
		if (isEnd) {
			if (skipDepth > 0) {
				skipDepth--;
			}
			// Always strip the marker line
			continue;
		}

		if (skipDepth === 0) {
			output.push(line.includes('@feature') ? processInlineSpans(line, enabledTags) : line);
		}
	}

	return output.join('\n');
}

/** A tag is one term (`auth`, `!jobs`) or several joined by `+`, all of which must hold. */
function isTagIncluded(rawTag: string, enabledTags: Set<string>): boolean {
	return rawTag.split('+').every((term) => {
		const negated = term.startsWith('!');
		const isEnabled = enabledTags.has(negated ? term.slice(1) : term);
		return negated ? !isEnabled : isEnabled;
	});
}

function processInlineSpans(line: string, enabledTags: Set<string>): string {
	return line.replace(INLINE_SPAN, (_match, tag: string, text: string) =>
		isTagIncluded(tag, enabledTags) ? text : ''
	);
}

function matchStart(line: string): string | null {
	for (const pattern of MARKER_PATTERNS) {
		const match = pattern.start.exec(line);
		if (match?.[1]) return match[1];
	}
	return null;
}

function matchEnd(line: string): boolean {
	return MARKER_PATTERNS.some((pattern) => pattern.end.test(line));
}

/**
 * Removes a comma left dangling before a closing `}` or `]` once a gated last
 * entry of a JSON object or array was dropped. Line-based: a line ending in `,`
 * whose next non-blank line starts with `}` or `]` loses that comma.
 *
 * @param content - Processed JSON content
 * @returns The content with dangling commas removed
 */
export function removeDanglingJsonCommas(content: string): string {
	const lines = content.split('\n');
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i] ?? '';
		if (!/,\s*$/.test(line)) continue;
		let next = i + 1;
		while (next < lines.length && (lines[next] ?? '').trim() === '') next++;
		if (/^\s*[}\]]/.test(lines[next] ?? '')) lines[i] = line.replace(/,(\s*)$/, '$1');
	}
	return lines.join('\n');
}
