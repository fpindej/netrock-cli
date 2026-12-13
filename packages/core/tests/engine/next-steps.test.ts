import { describe, it, expect } from 'vitest';
import { getNextSteps } from '../../src/engine/next-steps.js';
import { deriveNames } from '../../src/engine/naming.js';
import { resolvePorts } from '../../src/engine/placeholders.js';
import { resolveFeatures } from '../../src/graph/resolver.js';
import type { FeatureId } from '../../src/features/types.js';

const names = deriveNames('acme-shop');

function steps(ids: FeatureId[], basePort = 13000, superuserEmail?: string) {
	return getNextSteps({
		names,
		ports: resolvePorts(basePort),
		features: resolveFeatures(new Set(ids)),
		superuserEmail
	});
}

const caption = (ids: FeatureId[]) => steps(ids).steps.find((s) => s.id === 'run')?.caption;

describe('getNextSteps', () => {
	it('builds unzip, setup and run commands for both shells', () => {
		expect(steps(['core']).steps).toEqual([
			{
				id: 'unzip',
				title: 'Unzip',
				caption: '',
				command: {
					posix: 'unzip acme-shop.zip && cd acme-shop',
					windows: 'Expand-Archive acme-shop.zip -DestinationPath .; cd acme-shop'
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
				caption:
					'Aspire starts PostgreSQL as a container, then the API. The dashboard sign-in link appears in the console.',
				command: {
					posix: 'dotnet run --project src/backend/AcmeShop.AppHost',
					windows: 'dotnet run --project src/backend/AcmeShop.AppHost'
				}
			}
		]);
	});

	it('mirrors the generated README run captions', () => {
		expect(caption(['core', 'frontend'])).toBe(
			'Aspire starts PostgreSQL as a container, then the API and the frontend dev server. The dashboard sign-in link appears in the console.'
		);
		expect(caption(['file-storage'])).toBe(
			'Aspire starts PostgreSQL and RustFS as containers, then the API. The dashboard sign-in link appears in the console.'
		);
		expect(caption(['email'])).toBe(
			'Aspire starts PostgreSQL and MailPit as containers, then the API. The dashboard sign-in link appears in the console.'
		);
		expect(caption(['file-storage', 'email', 'frontend'])).toBe(
			'Aspire starts PostgreSQL, RustFS and MailPit as containers, then the API and the frontend dev server. The dashboard sign-in link appears in the console.'
		);
	});

	it('requires Node.js only with the frontend', () => {
		expect(steps(['core']).prerequisites.map((p) => p.id)).toEqual(['docker', 'dotnet', 'git']);
		expect(steps(['frontend']).prerequisites.map((p) => p.label)).toEqual([
			'Docker (running)',
			'.NET 10 SDK',
			'Git',
			'Node.js 24 or later with corepack enable'
		]);
	});

	it('lists local URLs by feature', () => {
		expect(steps(['core']).urls).toEqual([
			{ id: 'scalar', label: 'API reference', url: 'http://localhost:13002/scalar' },
			{ id: 'dashboard', label: 'Aspire dashboard', url: 'https://localhost:13001' }
		]);
		expect(steps(['email', 'frontend']).urls.map((u) => u.id)).toEqual([
			'frontend',
			'scalar',
			'dashboard',
			'mailpit'
		]);
	});

	it('uses the custom base port everywhere', () => {
		expect(steps(['email', 'frontend'], 14000).urls.map((u) => u.url)).toEqual([
			'http://localhost:14000',
			'http://localhost:14002/scalar',
			'https://localhost:14001',
			'http://localhost:14008'
		]);
	});

	it('shows the sign-in hint only with auth and never the password', () => {
		expect(steps(['core']).signIn).toBeNull();
		expect(steps(['auth']).signIn).toBe(
			'Sign in as superuser@test.com with the dev password from src/backend/AcmeShop.WebApi/appsettings.Development.json (local development only).'
		);
		const custom = steps(['auth'], 13000, 'me@acme.dev');
		expect(custom.signIn).toBe(
			'Sign in as me@acme.dev with the dev password from src/backend/AcmeShop.WebApi/appsettings.Development.json (local development only).'
		);
		expect(JSON.stringify(custom)).not.toContain('Superuser123!');
	});
});
