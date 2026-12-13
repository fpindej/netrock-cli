import { error } from '@sveltejs/kit';
import { summarizeRelease } from '#lib/seo/changelog.ts';
import { releases } from '#lib/seo/releases.ts';

// Runs only at build (prerendered), so the changelog never ships to the browser
export function load() {
	const latestRelease = releases[0];
	if (!latestRelease) error(500, 'CHANGELOG.md has no releases');
	return { latestRelease: summarizeRelease(latestRelease) };
}
