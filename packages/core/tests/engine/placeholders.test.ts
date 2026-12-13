import { describe, it, expect } from 'vitest';
import {
	resolvePorts,
	validateBasePort,
	substitutePlaceholders,
	DEFAULT_BASE_PORT,
	DEFAULT_SUPERUSER,
	MIN_BASE_PORT,
	MAX_BASE_PORT
} from '../../src/engine/placeholders.js';
import { deriveNames } from '../../src/engine/naming.js';

describe('resolvePorts', () => {
	it('defaults to base port 13000 like netrock init', () => {
		expect(DEFAULT_BASE_PORT).toBe(13000);
		expect(resolvePorts().base).toBe(13000);
	});

	it('lays out base to base+10 in netrock init order', () => {
		expect(resolvePorts(14000)).toEqual({
			base: 14000,
			frontend: 14000,
			dashboard: 14001,
			api: 14002,
			pgAdmin: 14003,
			postgres: 14004,
			storage: 14005,
			storageConsole: 14006,
			mailpitSmtp: 14007,
			mailpit: 14008,
			otlp: 14009,
			resourceService: 14010
		});
	});

	it('uses eleven distinct ports', () => {
		const { base, ...ports } = resolvePorts(20000);
		expect(base).toBe(20000);
		expect(new Set(Object.values(ports)).size).toBe(11);
	});

	it('throws for an out-of-range base port', () => {
		expect(() => resolvePorts(80)).toThrow();
		expect(() => resolvePorts(65530)).toThrow();
	});
});

describe('validateBasePort', () => {
	it('accepts the bounds', () => {
		expect(MIN_BASE_PORT).toBe(1024);
		expect(MAX_BASE_PORT).toBe(65525);
		expect(validateBasePort(MIN_BASE_PORT)).toBeNull();
		expect(validateBasePort(MAX_BASE_PORT)).toBeNull();
	});

	it('rejects ports outside the bounds', () => {
		expect(validateBasePort(MIN_BASE_PORT - 1)).not.toBeNull();
		expect(validateBasePort(MAX_BASE_PORT + 1)).not.toBeNull();
	});

	it('rejects non-integers', () => {
		expect(validateBasePort(13000.5)).not.toBeNull();
		expect(validateBasePort(Number.NaN)).not.toBeNull();
	});
});

describe('substitutePlaceholders', () => {
	const names = deriveNames('AcmeShop');
	const ports = resolvePorts(14000);
	const secrets = { jwtSecret: 'J'.repeat(64), encryptionKey: 'E'.repeat(64) };

	it('fills every placeholder netrock init fills', () => {
		const content = [
			'{INIT_FRONTEND_PORT}',
			'{INIT_DASHBOARD_PORT}',
			'{INIT_API_PORT}',
			'{INIT_OTLP_PORT}',
			'{INIT_RESOURCE_SERVICE_PORT}',
			'{INIT_PROJECT_SLUG}',
			'{INIT_JWT_SECRET}',
			'{INIT_ENCRYPTION_KEY}',
			'{INIT_SUPERUSER_EMAIL}',
			'{INIT_SUPERUSER_PASSWORD}'
		].join('\n');

		const result = substitutePlaceholders(content, {
			names,
			ports,
			secrets,
			superuser: DEFAULT_SUPERUSER
		});

		expect(result.split('\n')).toEqual([
			'14000',
			'14001',
			'14002',
			'14009',
			'14010',
			'acme-shop',
			secrets.jwtSecret,
			secrets.encryptionKey,
			DEFAULT_SUPERUSER.email,
			DEFAULT_SUPERUSER.password
		]);
		expect(result).not.toContain('{INIT_');
	});

	it('replaces every occurrence', () => {
		const result = substitutePlaceholders('{INIT_API_PORT} {INIT_API_PORT}', {
			names,
			ports,
			secrets,
			superuser: DEFAULT_SUPERUSER
		});
		expect(result).toBe('14002 14002');
	});

	it('JSON-escapes the superuser credentials', () => {
		const superuser = { email: 'admin@example.com', password: 'p"a\\ss' };
		const json = `{ "Email": "{INIT_SUPERUSER_EMAIL}", "Password": "{INIT_SUPERUSER_PASSWORD}" }`;
		const result = substitutePlaceholders(json, { names, ports, secrets, superuser });
		expect(JSON.parse(result)).toEqual({ Email: superuser.email, Password: superuser.password });
	});

	it('defaults to the netrock dev superuser', () => {
		expect(DEFAULT_SUPERUSER).toEqual({
			email: 'superuser@test.com',
			password: 'Superuser123!'
		});
	});
});
