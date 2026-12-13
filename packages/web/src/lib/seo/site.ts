export const SITE_URL = 'https://netrock.dev';
export const SITE_NAME = 'netrock';
export const AUTHOR = 'Filip Pindej';
export const OG_IMAGE = `${SITE_URL}/og-preview.png`;
export const OG_IMAGE_ALT = 'netrock: production-ready .NET 10, configured in your browser';
export const FEED_PATH = '/changelog.xml';
export const FEED_TITLE = 'netrock changelog';

/** Indexable routes, in sitemap order. */
export const INDEXED_PATHS = ['/', '/faq', '/changelog', '/why'];

/** Absolute URL for a site path. */
export function absoluteUrl(path: string): string {
	return SITE_URL + path;
}

/** Per-route title and description (spec section 13). */
export const pageMeta = {
	home: {
		title: 'netrock - .NET 10 project generator for NETrock',
		description:
			'Generate a production-ready .NET 10 Clean Architecture API with an optional SvelteKit frontend. Pick features, name it, download a ZIP built in your browser.',
		canonical: absoluteUrl('/')
	},
	faq: {
		title: 'Questions - netrock',
		description:
			'Answers about the netrock generator, the generated .NET 10 project, ports, Windows, updates, multitenancy and privacy.',
		canonical: absoluteUrl('/faq')
	},
	changelog: {
		title: 'Changelog - netrock',
		description: 'What changed in netrock-generated projects and on netrock.dev, newest first.',
		canonical: absoluteUrl('/changelog')
	},
	why: {
		title: 'Why netrock',
		description:
			'Why netrock generates source code instead of shipping a framework, and how its features depend on each other.',
		canonical: absoluteUrl('/why')
	},
	notFound: {
		title: 'Page not found - netrock'
	}
} as const;

/** JSON-LD for `/`: the generator as a free web application (pass `stats.siteVersion`). */
export function webApplicationJsonLd(siteVersion: string): Record<string, unknown> {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: SITE_NAME,
		url: pageMeta.home.canonical,
		description: pageMeta.home.description,
		applicationCategory: 'DeveloperApplication',
		operatingSystem: 'Any',
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
		author: { '@type': 'Person', name: AUTHOR },
		softwareVersion: siteVersion
	};
}

/** Serializes JSON-LD for an inline script; `<` is escaped so content cannot close the tag. */
export function serializeJsonLd(data: Record<string, unknown>): string {
	return JSON.stringify(data).replace(/</g, '\\u003c');
}
