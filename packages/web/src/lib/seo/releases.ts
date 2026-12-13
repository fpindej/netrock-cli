import changelog from 'virtual:changelog';
import { parseChangelog } from './changelog.ts';

/**
 * Releases from CHANGELOG.md, newest first. Import only from prerendered,
 * non-hydrated code (content routes, `+server.ts`): importing it from a hydrated
 * page ships the whole changelog to the browser.
 */
export const releases = parseChangelog(changelog);

/** Date of the newest release, `YYYY-MM-DD`; used as the sitemap `lastmod`. */
export const latestReleaseDate = releases[0]?.date ?? '';
