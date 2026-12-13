import type { FeatureId } from '../features/types.js';
import type { ProjectNames } from './naming.js';
import { DEFAULT_SUPERUSER, type ProjectPorts } from './placeholders.js';

/** Input for {@link getNextSteps}. */
export interface NextStepsInput {
	names: ProjectNames;
	ports: ProjectPorts;
	/** The resolved feature set, including `frontend` when it is on. */
	features: Set<FeatureId>;
	/** Dev superuser email shown in the sign-in hint. Defaults to the template's dev superuser. */
	superuserEmail?: string;
}

/** A tool the developer needs before running the generated project. */
export interface Prerequisite {
	id: 'docker' | 'dotnet' | 'git' | 'node';
	label: string;
	url: string;
}

/** One command step after download. */
export interface NextStep {
	id: 'unzip' | 'setup' | 'run';
	title: string;
	/** Explanation shown under the title; empty when the command speaks for itself. */
	caption: string;
	command: { posix: string; windows: string };
}

/** A local URL of the running stack. */
export interface LocalUrl {
	id: 'frontend' | 'scalar' | 'dashboard' | 'mailpit';
	label: string;
	url: string;
}

/** Everything needed to go from a downloaded ZIP to a running app. */
export interface NextSteps {
	prerequisites: Prerequisite[];
	steps: NextStep[];
	urls: LocalUrl[];
	/** Sign-in hint for the dev superuser, or `null` without Authentication. */
	signIn: string | null;
}

/** Joins words as "A", "A and B" or "A, B and C". */
function joinList(items: string[]): string {
	if (items.length <= 1) return items.join('');
	return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * Describes what Aspire starts, mirroring the generated README.
 */
function runCaption(features: Set<FeatureId>): string {
	const containers = ['PostgreSQL'];
	if (features.has('file-storage')) containers.push('RustFS');
	if (features.has('email')) containers.push('MailPit');
	const noun = containers.length === 1 ? 'a container' : 'containers';
	const apps = features.has('frontend') ? 'the API and the frontend dev server' : 'the API';
	return `Aspire starts ${joinList(containers)} as ${noun}, then ${apps}. The dashboard sign-in link appears in the console.`;
}

/**
 * Builds the steps from a downloaded ZIP to a running app for one project.
 * The web generator and the CLI both print from this, so they never disagree.
 */
export function getNextSteps(input: NextStepsInput): NextSteps {
	const { names, ports, features } = input;
	const slug = names.kebabCase;

	const prerequisites: Prerequisite[] = [
		{
			id: 'docker',
			label: 'Docker (running)',
			url: 'https://docs.docker.com/get-started/get-docker/'
		},
		{
			id: 'dotnet',
			label: '.NET 10 SDK',
			url: 'https://dotnet.microsoft.com/download/dotnet/10.0'
		},
		{ id: 'git', label: 'Git', url: 'https://git-scm.com/downloads' }
	];
	if (features.has('frontend')) {
		prerequisites.push({
			id: 'node',
			label: 'Node.js 24 or later with corepack enable',
			url: 'https://nodejs.org/en/download'
		});
	}

	const run = `dotnet run --project src/backend/${names.pascalCase}.AppHost`;
	const steps: NextStep[] = [
		{
			id: 'unzip',
			title: 'Unzip',
			caption: '',
			command: {
				posix: `unzip ${slug}.zip && cd ${slug}`,
				windows: `Expand-Archive ${slug}.zip -DestinationPath .; cd ${slug}`
			}
		},
		{
			id: 'setup',
			title: 'Set up',
			caption:
				'Creates a git repository if there is none, restores, builds, creates the initial migration, runs the tests and commits. It shows the plan before changing anything and removes itself when it succeeds.',
			command: { posix: './setup.sh', windows: '.\\setup.ps1' }
		},
		{
			id: 'run',
			title: 'Run',
			caption: runCaption(features),
			command: { posix: run, windows: run }
		}
	];

	const urls: LocalUrl[] = [];
	if (features.has('frontend')) {
		urls.push({ id: 'frontend', label: 'Frontend', url: `http://localhost:${ports.frontend}` });
	}
	urls.push(
		{ id: 'scalar', label: 'API reference', url: `http://localhost:${ports.api}/scalar` },
		{ id: 'dashboard', label: 'Aspire dashboard', url: `https://localhost:${ports.dashboard}` }
	);
	if (features.has('email')) {
		urls.push({ id: 'mailpit', label: 'MailPit', url: `http://localhost:${ports.mailpit}` });
	}

	const email = input.superuserEmail ?? DEFAULT_SUPERUSER.email;
	const signIn = features.has('auth')
		? `Sign in as ${email} with the dev password from src/backend/${names.pascalCase}.WebApi/appsettings.Development.json (local development only).`
		: null;

	return { prerequisites, steps, urls, signIn };
}
