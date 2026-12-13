import { buildAtomFeed } from '#lib/seo/feeds.ts';
import { releases } from '#lib/seo/releases.ts';

export const prerender = true;

export function GET(): Response {
	return new Response(buildAtomFeed(releases), {
		headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' }
	});
}
