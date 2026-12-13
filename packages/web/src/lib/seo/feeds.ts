import { releaseToHtml, type Release } from './changelog.ts';
import { escapeHtml } from './inline.ts';
import { AUTHOR, FEED_PATH, FEED_TITLE, absoluteUrl } from './site.ts';

/** Number of releases in the Atom feed. */
export const FEED_SIZE = 20;

/** RFC 3339 timestamp for a `YYYY-MM-DD` release date (midnight UTC). */
function timestamp(date: string): string {
	return `${date}T00:00:00Z`;
}

/** Atom feed of the newest releases. */
export function buildAtomFeed(releases: Release[]): string {
	const changelogUrl = absoluteUrl('/changelog');
	const entries = releases.slice(0, FEED_SIZE).map((release) => {
		const url = `${changelogUrl}#${release.anchor}`;
		return [
			'\t<entry>',
			`\t\t<id>${escapeHtml(url)}</id>`,
			`\t\t<title>netrock ${escapeHtml(release.version)}</title>`,
			`\t\t<link rel="alternate" type="text/html" href="${escapeHtml(url)}"/>`,
			`\t\t<updated>${timestamp(release.date)}</updated>`,
			`\t\t<content type="html">${escapeHtml(releaseToHtml(release))}</content>`,
			'\t</entry>'
		].join('\n');
	});
	const updated = releases[0] ? timestamp(releases[0].date) : '1970-01-01T00:00:00Z';

	return [
		'<?xml version="1.0" encoding="utf-8"?>',
		'<feed xmlns="http://www.w3.org/2005/Atom">',
		`\t<id>${changelogUrl}</id>`,
		`\t<title>${FEED_TITLE}</title>`,
		'\t<subtitle>What changed in generated projects and on netrock.dev.</subtitle>',
		`\t<link rel="self" type="application/atom+xml" href="${absoluteUrl(FEED_PATH)}"/>`,
		`\t<link rel="alternate" type="text/html" href="${changelogUrl}"/>`,
		`\t<updated>${updated}</updated>`,
		`\t<author><name>${AUTHOR}</name></author>`,
		...entries,
		'</feed>',
		''
	].join('\n');
}

/** Sitemap of the indexable routes, all stamped with the newest release date. */
export function buildSitemap(paths: string[], lastmod: string): string {
	const urls = paths.map((path) =>
		[
			'\t<url>',
			`\t\t<loc>${escapeHtml(absoluteUrl(path))}</loc>`,
			...(lastmod ? [`\t\t<lastmod>${lastmod}</lastmod>`] : []),
			'\t</url>'
		].join('\n')
	);
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...urls,
		'</urlset>',
		''
	].join('\n');
}
