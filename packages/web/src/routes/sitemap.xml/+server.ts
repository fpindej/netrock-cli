import { buildSitemap } from '#lib/seo/feeds.ts';
import { latestReleaseDate } from '#lib/seo/releases.ts';
import { INDEXED_PATHS } from '#lib/seo/site.ts';

export const prerender = true;

export function GET(): Response {
	return new Response(buildSitemap(INDEXED_PATHS, latestReleaseDate), {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' }
	});
}
