import type { ProjectNames } from './naming.js';

/** Default base port, the same as netrock's init. */
export const DEFAULT_BASE_PORT = 13000;

/** Lowest base port netrock's init accepts. */
export const MIN_BASE_PORT = 1024;

/** Highest base port: the stack uses base to base+10. */
export const MAX_BASE_PORT = 65525;

/** Default dev superuser, seeded from `appsettings.Development.json`. Dev only. */
export const DEFAULT_SUPERUSER: Superuser = {
	email: 'superuser@test.com',
	password: 'Superuser123!'
};

/** Dev superuser credentials written into `appsettings.Development.json`. */
export interface Superuser {
	email: string;
	password: string;
}

/**
 * Local ports of a generated project, all derived from one base port.
 * The layout matches netrock's init so docs and tooling agree.
 */
export interface ProjectPorts {
	base: number;
	frontend: number;
	dashboard: number;
	api: number;
	pgAdmin: number;
	postgres: number;
	storage: number;
	storageConsole: number;
	mailpitSmtp: number;
	mailpit: number;
	otlp: number;
	resourceService: number;
}

/**
 * Validates a base port.
 *
 * @returns An error message, or `null` when the port is valid
 */
export function validateBasePort(port: number): string | null {
	if (!Number.isInteger(port) || port < MIN_BASE_PORT || port > MAX_BASE_PORT) {
		return `Base port must be a whole number from ${MIN_BASE_PORT} to ${MAX_BASE_PORT}`;
	}
	return null;
}

/**
 * Derives every local port from the base port: frontend at base, the Aspire
 * dashboard at base+1, the API at base+2, up to the Aspire resource service at base+10.
 *
 * @throws When the base port is out of range
 */
export function resolvePorts(basePort: number = DEFAULT_BASE_PORT): ProjectPorts {
	const error = validateBasePort(basePort);
	if (error) throw new Error(error);
	return {
		base: basePort,
		frontend: basePort,
		dashboard: basePort + 1,
		api: basePort + 2,
		pgAdmin: basePort + 3,
		postgres: basePort + 4,
		storage: basePort + 5,
		storageConsole: basePort + 6,
		mailpitSmtp: basePort + 7,
		mailpit: basePort + 8,
		otlp: basePort + 9,
		resourceService: basePort + 10
	};
}

/** Values that fill the `{INIT_*}` placeholders. */
export interface PlaceholderValues {
	names: ProjectNames;
	ports: ProjectPorts;
	secrets: { jwtSecret: string; encryptionKey: string };
	superuser: Superuser;
}

/** Escapes a value for use inside a JSON string literal. */
function jsonEscape(value: string): string {
	return JSON.stringify(value).slice(1, -1);
}

/**
 * Replaces every `{INIT_*}` placeholder netrock's init fills in.
 * Superuser values are JSON-escaped: they only appear in JSON files.
 */
export function substitutePlaceholders(content: string, values: PlaceholderValues): string {
	const { names, ports, secrets, superuser } = values;
	return content
		.replaceAll('{INIT_FRONTEND_PORT}', String(ports.frontend))
		.replaceAll('{INIT_DASHBOARD_PORT}', String(ports.dashboard))
		.replaceAll('{INIT_API_PORT}', String(ports.api))
		.replaceAll('{INIT_OTLP_PORT}', String(ports.otlp))
		.replaceAll('{INIT_RESOURCE_SERVICE_PORT}', String(ports.resourceService))
		.replaceAll('{INIT_PROJECT_SLUG}', names.kebabCase)
		.replaceAll('{INIT_JWT_SECRET}', secrets.jwtSecret)
		.replaceAll('{INIT_ENCRYPTION_KEY}', secrets.encryptionKey)
		.replaceAll('{INIT_SUPERUSER_EMAIL}', jsonEscape(superuser.email))
		.replaceAll('{INIT_SUPERUSER_PASSWORD}', jsonEscape(superuser.password));
}
