import { toHtml } from './inline.ts';

/** One `### Heading` block of a release, e.g. Added with its bullets. */
export interface ReleaseSection {
	title: string;
	/** Bullet texts with backtick code spans kept as markdown. */
	items: string[];
}

/** A release parsed from CHANGELOG.md. */
export interface Release {
	version: string;
	/** ISO date, `YYYY-MM-DD`. */
	date: string;
	/** Fragment id on /changelog, e.g. `v0-11-0`. */
	anchor: string;
	/** NETrock release this generator version tracks, from a "Tracks NETrock x.y.z" line. */
	tracks: string | null;
	sections: ReleaseSection[];
}

const HEADING = /^\[([^\]]+)\]\s*-\s*(\d{4}-\d{2}-\d{2})\s*$/;
const TRACKS = /^Tracks NETrock (\d+\.\d+\.\d+)\b/;

/** Fragment id for a version: `0.11.0` becomes `v0-11-0`. */
export function releaseAnchor(version: string): string {
	return 'v' + version.replace(/[^A-Za-z0-9]+/g, '-');
}

/**
 * Parses a Keep a Changelog file. Releases come back newest first, as written.
 * Continuation lines of a bullet are joined to it; anything before the first
 * release heading is ignored.
 */
export function parseChangelog(raw: string): Release[] {
	const releases: Release[] = [];
	let release: Release | null = null;
	let section: ReleaseSection | null = null;
	let lastItem = -1;

	for (const line of raw.split(/\r?\n/)) {
		if (line.startsWith('## ')) {
			const match = line.slice(3).trim().match(HEADING);
			section = null;
			lastItem = -1;
			if (!match) {
				release = null;
				continue;
			}
			const version = match[1] ?? '';
			release = {
				version,
				date: match[2] ?? '',
				anchor: releaseAnchor(version),
				tracks: null,
				sections: []
			};
			releases.push(release);
			continue;
		}
		if (!release) continue;

		const trimmed = line.trim();
		if (line.startsWith('### ')) {
			section = { title: line.slice(4).trim(), items: [] };
			release.sections.push(section);
			lastItem = -1;
		} else if (/^[-*] /.test(line) && section) {
			section.items.push(line.slice(2).trim());
			lastItem = section.items.length - 1;
		} else if (trimmed && section && lastItem >= 0 && /^\s/.test(line)) {
			section.items[lastItem] += ' ' + trimmed;
		} else if (trimmed) {
			const tracks = trimmed.match(TRACKS);
			if (tracks) release.tracks = tracks[1] ?? null;
			lastItem = -1;
		} else {
			lastItem = -1;
		}
	}

	return releases.filter((r) => r.sections.some((s) => s.items.length > 0));
}

/** HTML body of a release for the Atom feed: one heading and list per section. */
export function releaseToHtml(release: Release): string {
	return release.sections
		.filter((s) => s.items.length > 0)
		.map((s) => {
			const items = s.items.map((item) => `<li>${toHtml(item)}</li>`).join('');
			return `<h3>${toHtml(s.title)}</h3><ul>${items}</ul>`;
		})
		.join('');
}

/** A release trimmed for the home page card: its first bullets, in section order. */
export interface ReleaseSummary {
	version: string;
	date: string;
	anchor: string;
	tracks: string | null;
	highlights: string[];
}

/** Trims a release to `count` bullets so a hydrated page does not carry the whole changelog. */
export function summarizeRelease(release: Release, count = 3): ReleaseSummary {
	const { version, date, anchor, tracks } = release;
	const highlights = release.sections.flatMap((s) => s.items).slice(0, count);
	return { version, date, anchor, tracks, highlights };
}
