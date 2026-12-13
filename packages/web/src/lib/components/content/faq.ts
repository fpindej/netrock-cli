import { stats } from 'virtual:stats';
import { toPlainText } from '#lib/seo/inline.ts';

/** One question. `a` marks code with backticks; `teaser` items also appear on `/`. */
export interface FaqEntry {
	id: string;
	q: string;
	a: string;
	teaser?: boolean;
}

export interface FaqGroup {
	id: string;
	title: string;
	items: FaqEntry[];
}

/** Fragment id for a question: lowercase words joined by hyphens. */
export function faqSlug(question: string): string {
	return question
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

function entry(q: string, a: string, teaser = false): FaqEntry {
	return { id: faqSlug(q), q, a, ...(teaser ? { teaser } : {}) };
}

const minimalFiles = stats.presetFiles.minimal.api;

/** The full FAQ in display order (spec 3.3). */
export const faqGroups: FaqGroup[] = [
	{
		id: 'generator',
		title: 'Generator',
		items: [
			entry(
				'What exactly do I download?',
				'A ZIP with one folder named after your project: a .NET 10 solution with Clean Architecture, PostgreSQL and Aspire, the features you picked, and the SvelteKit frontend if you kept it. Run `./setup.sh` once to build it, create the initial migration, run the tests and commit.',
				true
			),
			entry(
				'Can I change features later?',
				'Not with the generator. After download it is plain source code, so you add or remove things by hand. To compare, generate a second project with the features you want and diff the two.',
				true
			),
			entry(
				'Which ports does it use?',
				'Eleven consecutive ports from the base port you choose (default 13000). The frontend is on the base port, the Aspire dashboard on base+1 and the API on base+2.'
			),
			entry(
				'Does it work on Windows?',
				'Yes. Use the PowerShell setup script, `.\\setup.ps1`, instead of `./setup.sh`. Docker Desktop, the .NET 10 SDK and Git are required. With the SvelteKit frontend you also need Node.js 24 or later with `corepack enable`.'
			),
			entry(
				'Why SvelteKit with a .NET backend?',
				'SvelteKit runs as a backend for the frontend: it renders pages and keeps the auth cookies on the server side of a `/api/*` proxy, while the .NET API does the real work. Treat it as a full reference client. Keep it, replace it, or use only the API.'
			),
			entry(
				'Is this too much for a small project?',
				`That is what feature selection is for. Minimal is ${minimalFiles} files as an API only project, with no authentication. Add auth, jobs or email when you need them; what you leave out does not ship.`
			),
			entry(
				'Will there be other frontends?',
				'The API is client-agnostic. Choose API only and call it from any client.'
			)
		]
	},
	{
		id: 'generated-project',
		title: 'Generated project',
		items: [
			entry(
				'Do I depend on netrock after generating?',
				'No. It is plain source code you own, with no runtime package from netrock or NETrock.',
				true
			),
			entry(
				'Can I swap pieces out later?',
				'Yes, the code is yours and the layers sit behind interfaces. PostgreSQL is the only supported database, and the data layer uses PostgreSQL features such as JSONB, so switching databases is real work.'
			),
			entry(
				'Is it multi-tenant?',
				'Single tenant today. Role and permission scopes (Tenant and Platform) and the authority seam are already built, and multitenancy is planned in NETrock.'
			),
			entry(
				'How do I get updates from newer NETrock releases?',
				'There is no runtime dependency to update. Read the NETrock release notes and port what you want; since 0.11.0 the changelog names the NETrock release each generator version tracks.'
			),
			entry(
				'How is this different from ABP?',
				'ABP is a framework you depend on at runtime. netrock generates source code: download it and it is yours, with no runtime dependency.',
				true
			),
			entry(
				'Is it production ready?',
				'It ships secure defaults, tests and Dockerfiles, and a Before You Ship checklist in `docs/before-you-ship.md`. Work through that list before you deploy.'
			)
		]
	},
	{
		id: 'trust-and-privacy',
		title: 'Trust and privacy',
		items: [
			entry(
				'Is anything sent to a server?',
				'No. The templates are static files served with the site and the ZIP is built in your browser. The site sets no cookies, runs no analytics and makes no third-party requests.',
				true
			),
			entry(
				'What happens to the superuser password I type?',
				'It is written only into `appsettings.Development.json` inside your ZIP. It is never put in the share link or stored by the site.'
			),
			entry(
				'How much was built with AI?',
				'Architecture, security decisions and code reviews are mine. Implementation gets heavy AI assistance, always tested and reviewed before merge. The Claude Code setup ships in the generated project so you can see how it works.'
			),
			entry(
				'What is the license?',
				'The generator and the NETrock template are MIT licensed. Generated projects include the NETrock MIT `LICENSE` file; replace it with your own license before you publish your code.'
			)
		]
	}
];

const allItems = faqGroups.flatMap((group) => group.items);

/** Teaser questions for the home page, in the spec's order. */
export const faqTeaser: FaqEntry[] = [
	'What exactly do I download?',
	'Is anything sent to a server?',
	'Do I depend on netrock after generating?',
	'Can I change features later?',
	'How is this different from ABP?'
].flatMap((q) => allItems.filter((item) => item.teaser && item.q === q));

/** FAQPage JSON-LD with plain-text answers. */
export function faqJsonLd(): Record<string, unknown> {
	return {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: allItems.map((item) => ({
			'@type': 'Question',
			name: item.q,
			acceptedAnswer: { '@type': 'Answer', text: toPlainText(item.a) }
		}))
	};
}
