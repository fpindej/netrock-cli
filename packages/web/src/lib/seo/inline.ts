/** A run of inline text: plain prose or a backtick code span. */
export interface Segment {
	code: boolean;
	text: string;
}

/** Splits markdown-style text on backticks into prose and code segments. */
export function toSegments(source: string): Segment[] {
	const segments: Segment[] = [];
	const parts = source.split('`');
	// An unmatched trailing backtick stays literal
	if (parts.length % 2 === 0) {
		const last = parts.pop() ?? '';
		parts[parts.length - 1] += '`' + last;
	}
	parts.forEach((text, index) => {
		if (text) segments.push({ code: index % 2 === 1, text });
	});
	return segments;
}

/** The text without code markers, for plain-text consumers such as JSON-LD. */
export function toPlainText(source: string): string {
	return toSegments(source)
		.map((segment) => segment.text)
		.join('');
}

const HTML_ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

/** Escapes text for HTML and XML element content and attribute values. */
export function escapeHtml(text: string): string {
	return text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

/** Renders segments to an HTML string with `<code>` for code spans. */
export function toHtml(source: string): string {
	return toSegments(source)
		.map((s) => (s.code ? `<code>${escapeHtml(s.text)}</code>` : escapeHtml(s.text)))
		.join('');
}
