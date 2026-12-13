import { describe, it, expect, beforeEach } from 'vitest';
import { generateProject } from '../../src/engine/generator.js';
import { registerManifest } from '../../src/features/manifest.js';
import type { TemplateSource } from '../../src/engine/types.js';

/** In-memory template source for testing. */
function createTestSource(files: Record<string, string>): TemplateSource {
	return {
		getFile(path: string) {
			return files[path];
		},
		getBinaryFile() {
			return undefined;
		},
		listFiles() {
			return Object.keys(files);
		}
	};
}

beforeEach(() => {
	// Register test manifests
	registerManifest({
		featureId: 'core',
		files: [
			{ path: 'src/MyProject.Domain/MyProject.Domain.csproj', templated: false },
			{ path: 'src/MyProject.WebApi/Program.cs', templated: true }
		]
	});

	registerManifest({
		featureId: 'auth',
		files: [{ path: 'src/MyProject.WebApi/Features/Auth/AuthController.cs', templated: false }]
	});

	registerManifest({
		featureId: 'audit',
		files: [
			{ path: 'src/MyProject.Infrastructure/Features/Audit/AuditService.cs', templated: false }
		]
	});
});

describe('generateProject', () => {
	it('includes files from enabled features only', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': 'var builder = WebApplication.CreateBuilder();',
			'src/MyProject.WebApi/Features/Auth/AuthController.cs': 'public class AuthController {}',
			'src/MyProject.Infrastructure/Features/Audit/AuditService.cs': 'public class AuditService {}'
		});

		const result = generateProject(
			{ projectName: 'cool-app', features: new Set(['core', 'auth']) },
			source
		);

		const paths = result.files.map((f) => f.path);
		expect(paths).toContain('src/CoolApp.Domain/CoolApp.Domain.csproj');
		expect(paths).toContain('src/CoolApp.WebApi/Features/Auth/AuthController.cs');
		expect(paths).not.toContain(expect.stringContaining('Audit'));
	});

	it('substitutes namespace in file content', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj':
				'<RootNamespace>MyProject.Domain</RootNamespace>',
			'src/MyProject.WebApi/Program.cs': 'using MyProject.Domain;',
			'src/MyProject.WebApi/Features/Auth/AuthController.cs':
				'namespace MyProject.WebApi.Features.Auth;'
		});

		const result = generateProject(
			{ projectName: 'cool-app', features: new Set(['core', 'auth']) },
			source
		);

		const csproj = result.files.find((f) => f.path.endsWith('.csproj'));
		expect(csproj?.content).toContain('CoolApp.Domain');
		expect(csproj?.content).not.toContain('MyProject');

		const controller = result.files.find((f) => f.path.endsWith('AuthController.cs'));
		expect(controller?.content).toContain('CoolApp.WebApi');
	});

	it('substitutes namespace in file paths', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': 'app.Run();',
			'src/MyProject.WebApi/Features/Auth/AuthController.cs': 'class AuthController {}'
		});

		const result = generateProject(
			{ projectName: 'cool-app', features: new Set(['core', 'auth']) },
			source
		);

		const paths = result.files.map((f) => f.path);
		expect(paths.every((p) => !p.includes('MyProject'))).toBe(true);
		expect(paths.some((p) => p.includes('CoolApp'))).toBe(true);
	});

	it('processes @feature markers in templated files', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': [
				'var builder = WebApplication.CreateBuilder();',
				'// @feature audit',
				'builder.Services.AddAuditTrail();',
				'// @end',
				'app.Run();'
			].join('\n'),
			'src/MyProject.WebApi/Features/Auth/AuthController.cs': 'class AuthController {}'
		});

		// Without audit feature
		const result = generateProject(
			{ projectName: 'test', features: new Set(['core', 'auth']) },
			source
		);

		const program = result.files.find((f) => f.path.endsWith('Program.cs'));
		expect(program?.content).not.toContain('AddAuditTrail');
		expect(program?.content).toContain('app.Run();');
	});

	it('replaces secret placeholders', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': 'app.Run();',
			'src/MyProject.WebApi/appsettings.json':
				'{ "Jwt": { "Secret": "{INIT_JWT_SECRET}" }, "Encryption": { "Key": "{INIT_ENCRYPTION_KEY}" } }'
		});

		registerManifest({
			featureId: 'core',
			files: [
				{ path: 'src/MyProject.Domain/MyProject.Domain.csproj', templated: false },
				{ path: 'src/MyProject.WebApi/Program.cs', templated: true },
				{ path: 'src/MyProject.WebApi/appsettings.json', templated: true }
			]
		});

		const result = generateProject(
			{ projectName: 'test', features: new Set(['core', 'auth']) },
			source
		);

		const appsettings = result.files.find((f) => f.path.endsWith('appsettings.json'));
		expect(appsettings?.content).not.toContain('{INIT_JWT_SECRET}');
		expect(appsettings?.content).not.toContain('{INIT_ENCRYPTION_KEY}');
		expect(result.secrets.jwtSecret.length).toBeGreaterThan(0);
		expect(result.secrets.encryptionKey.length).toBeGreaterThan(0);
	});

	it('populates summary correctly', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': 'app.Run();',
			'src/MyProject.WebApi/Features/Auth/AuthController.cs': 'class AuthController {}'
		});

		const result = generateProject(
			{ projectName: 'test', features: new Set(['core', 'auth']) },
			source
		);

		expect(result.summary.totalFiles).toBe(3);
		expect(result.summary.enabledFeatures).toContain('core');
		expect(result.summary.enabledFeatures).toContain('auth');
	});

	it('derives project names correctly', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': 'app.Run();'
		});

		const result = generateProject(
			{ projectName: 'my-cool-app', features: new Set(['core']) },
			source
		);

		expect(result.names.pascalCase).toBe('MyCoolApp');
		expect(result.names.kebabCase).toBe('my-cool-app');
		expect(result.names.camelCase).toBe('myCoolApp');
		expect(result.names.lowercase).toBe('mycoolapp');
	});
	it('fills port, slug and superuser placeholders from the config', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': [
				'// api {INIT_API_PORT}, frontend {INIT_FRONTEND_PORT}',
				'// slug {INIT_PROJECT_SLUG}, user {INIT_SUPERUSER_EMAIL} {INIT_SUPERUSER_PASSWORD}'
			].join('\n')
		});

		const result = generateProject(
			{
				projectName: 'AcmeShop',
				features: new Set(['core']),
				basePort: 20000,
				superuser: { email: 'root@acme.test', password: 'Secret1!' }
			},
			source
		);

		const program = result.files.find((f) => f.path.endsWith('Program.cs'));
		expect(program?.content).toBe(
			'// api 20002, frontend 20000\n// slug acme-shop, user root@acme.test Secret1!'
		);
		expect(result.ports.base).toBe(20000);
		expect(result.ports.api).toBe(20002);
	});

	it('defaults to base port 13000', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': 'app.Run();'
		});

		const result = generateProject({ projectName: 'test', features: new Set(['core']) }, source);
		expect(result.ports.frontend).toBe(13000);
		expect(result.ports.resourceService).toBe(13010);
	});

	it('rejects an out-of-range base port', () => {
		const source = createTestSource({});
		expect(() =>
			generateProject({ projectName: 'test', features: new Set(['core']), basePort: 80 }, source)
		).toThrow();
	});

	it('generates 64-character alphanumeric secrets', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': 'app.Run();'
		});

		const result = generateProject({ projectName: 'test', features: new Set(['core']) }, source);
		expect(result.secrets.jwtSecret).toMatch(/^[A-Za-z0-9]{64}$/);
		expect(result.secrets.encryptionKey).toMatch(/^[A-Za-z0-9]{64}$/);
		expect(result.secrets.jwtSecret).not.toBe(result.secrets.encryptionKey);
	});

	it('skips templated files that render empty', () => {
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': '// @feature audit\nAddAudit();\n// @end\n'
		});

		const result = generateProject({ projectName: 'test', features: new Set(['core']) }, source);
		expect(result.files.map((f) => f.path)).not.toContain('src/Test.WebApi/Program.cs');
	});

	it('drops frontend paths from other manifests when frontend is off', () => {
		registerManifest({
			featureId: 'core',
			files: [
				{ path: 'src/MyProject.Domain/MyProject.Domain.csproj', templated: false },
				{ path: 'src/frontend/src/lib/core.ts', templated: false }
			]
		});
		registerManifest({ featureId: 'frontend', files: [] });
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/frontend/src/lib/core.ts': 'export {};'
		});

		const without = generateProject({ projectName: 'test', features: new Set(['core']) }, source);
		expect(without.files.map((f) => f.path)).not.toContain('src/frontend/src/lib/core.ts');

		const withFrontend = generateProject(
			{ projectName: 'test', features: new Set(['core', 'frontend']) },
			source
		);
		expect(withFrontend.files.map((f) => f.path)).toContain('src/frontend/src/lib/core.ts');
	});

	it('includes option-gated files only for selected options', () => {
		registerManifest({
			featureId: 'oauth',
			files: [
				{ path: 'oauth/Google.cs', templated: false, option: 'google' },
				{ path: 'oauth/Slack.cs', templated: false, option: 'slack' },
				{ path: 'oauth/Providers.cs', templated: true }
			]
		});
		const source = createTestSource({
			'src/MyProject.Domain/MyProject.Domain.csproj': '<Project />',
			'src/MyProject.WebApi/Program.cs': 'app.Run();',
			'oauth/Google.cs': 'google',
			'oauth/Slack.cs': 'slack',
			'oauth/Providers.cs': [
				'// @feature oauth:google',
				'Google',
				'// @end',
				'// @feature oauth:slack',
				'Slack',
				'// @end'
			].join('\n')
		});

		const result = generateProject(
			{
				projectName: 'test',
				features: new Set(['core', 'oauth']),
				featureOptions: new Map([['oauth', new Set(['slack'])]])
			},
			source
		);
		const paths = result.files.map((f) => f.path);
		expect(paths).toContain('oauth/Slack.cs');
		expect(paths).not.toContain('oauth/Google.cs');
		expect(result.files.find((f) => f.path === 'oauth/Providers.cs')?.content).toBe('Slack');

		// Without explicit options the definition defaults apply (Google on, Slack off)
		const defaults = generateProject(
			{ projectName: 'test', features: new Set(['core', 'oauth']) },
			source
		);
		const defaultPaths = defaults.files.map((f) => f.path);
		expect(defaultPaths).toContain('oauth/Google.cs');
		expect(defaultPaths).not.toContain('oauth/Slack.cs');
	});
});
