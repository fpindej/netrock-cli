import { describe, expect, it } from 'vitest';
import { parseChangelog, releaseAnchor, releaseToHtml, summarizeRelease } from './changelog.ts';
import { buildAtomFeed, buildSitemap } from './feeds.ts';
import { toPlainText, toSegments } from './inline.ts';

const SAMPLE = `# Changelog

Intro with [a link](https://example.com).

## [Unreleased]

### Added

- Not dated, skipped

## [0.11.0] - 2026-12-13

Tracks NETrock 1.6.1

### Added

- One-page generator with \`<script>\` safe text
  continued on the next line
- Second

### Fixed

- Third

## [0.10.0] - 2026-08-17

### Changed

- Older
`;

describe('parseChangelog', () => {
	const releases = parseChangelog(SAMPLE);

	it('keeps dated releases newest first', () => {
		expect(releases.map((r) => r.version)).toEqual(['0.11.0', '0.10.0']);
		expect(releases[0]?.date).toBe('2026-12-13');
	});

	it('reads sections, bullets, continuation lines and the tracked NETrock release', () => {
		const [latest, older] = releases;
		expect(latest?.tracks).toBe('1.6.1');
		expect(older?.tracks).toBeNull();
		expect(latest?.sections.map((s) => s.title)).toEqual(['Added', 'Fixed']);
		expect(latest?.sections[0]?.items[0]).toBe(
			'One-page generator with `<script>` safe text continued on the next line'
		);
	});

	it('builds dashed anchors', () => {
		expect(releaseAnchor('0.11.0')).toBe('v0-11-0');
		expect(releases[0]?.anchor).toBe('v0-11-0');
	});

	it('escapes HTML and renders code spans', () => {
		const html = releaseToHtml(releases[0]!);
		expect(html).toContain('<code>&lt;script&gt;</code>');
		expect(html).not.toContain('<script>');
	});

	it('summarizes the first bullets across sections', () => {
		expect(summarizeRelease(releases[0]!, 3).highlights).toHaveLength(3);
		expect(summarizeRelease(releases[0]!, 3).highlights[2]).toBe('Third');
	});
});

describe('inline segments', () => {
	it('splits code spans and keeps an unmatched backtick literal', () => {
		expect(toSegments('run `./setup.sh` now')).toEqual([
			{ code: false, text: 'run ' },
			{ code: true, text: './setup.sh' },
			{ code: false, text: ' now' }
		]);
		expect(toPlainText('a `b')).toBe('a `b');
	});
});

describe('feeds', () => {
	const releases = parseChangelog(SAMPLE);

	it('writes an Atom feed with RFC 3339 timestamps and escaped content', () => {
		const feed = buildAtomFeed(releases);
		expect(feed).toContain('<updated>2026-12-13T00:00:00Z</updated>');
		expect(feed).toContain('<id>https://netrock.dev/changelog#v0-11-0</id>');
		expect(feed).toContain('&lt;code&gt;&amp;lt;script&amp;gt;&lt;/code&gt;');
		expect(feed.match(/<entry>/g)).toHaveLength(2);
	});

	it('writes a sitemap with lastmod', () => {
		const sitemap = buildSitemap(['/', '/faq'], '2026-12-13');
		expect(sitemap).toContain('<loc>https://netrock.dev/faq</loc>');
		expect(sitemap.match(/<lastmod>2026-12-13<\/lastmod>/g)).toHaveLength(2);
	});
});
