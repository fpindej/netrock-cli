import type { FeatureId } from '@netrock/core';
import { stats } from 'virtual:stats';
import { capabilityProofs, type CapabilityId } from './proofs.ts';

/** A capability tile in "What is inside". */
export interface Capability {
	id: CapabilityId;
	title: string;
	body: string;
	/** Every feature the body describes: all on is in the project, some on is partly. */
	gates: FeatureId[];
	/** Template paths, validated at build. */
	proofs: string[];
}

function tile(id: CapabilityId, title: string, gates: FeatureId[], body: string): Capability {
	return { id, title, body, gates, proofs: capabilityProofs[id] };
}

/** The tiles in display order (spec 3.2 D). */
export const capabilities: Capability[] = [
	tile(
		'auth',
		'Auth and security',
		['auth', '2fa', 'oauth', 'captcha'],
		'HttpOnly cookie sessions with rotating refresh tokens and reuse detection, TOTP two-factor with recovery codes, 10 OAuth providers with encrypted credentials, Turnstile captcha, a Data Protection key ring in the database, PII masked on the server.'
	),
	tile(
		'admin',
		'Roles and admin',
		['admin', 'audit'],
		'Users and roles as ordered levels with drag-and-drop placement, atomic permissions enforced on the server, Tenant and Platform role scopes, and a per-user audit trail.'
	),
	tile(
		'backend',
		'Backend platform',
		['core'],
		'Result pattern, ProblemDetails with machine-readable error codes, OpenAPI with Scalar, health checks, Serilog with OpenTelemetry.'
	),
	tile(
		'jobs-email',
		'Jobs and email',
		['jobs', 'email'],
		'Hangfire jobs on PostgreSQL (with an admin API when Authentication is on), Liquid email templates, and emails retried through a job up to 5 times.'
	),
	tile(
		'files',
		'Files and media',
		['file-storage', 'avatars'],
		'S3-compatible storage with RustFS locally, plus avatar uploads stored as WebP with the longest side capped at 512px.'
	),
	tile(
		'ops',
		'Local dev and ops',
		['core'],
		'One command starts the whole stack under Aspire 17 with OpenTelemetry. Rate limits, production Dockerfiles and GitHub Actions CI.'
	),
	tile(
		'frontend',
		'SvelteKit frontend',
		['frontend'],
		'Svelte 5 reference client with a typed API client generated from OpenAPI, shadcn-svelte, i18n, a command palette, and light, dark and system themes.'
	),
	tile(
		'claude',
		'Claude Code setup',
		['claude', 'claude-skills'],
		`CLAUDE.md and FILEMAP.md for context, ${stats.rulesCount} path-scoped rules files, ${stats.agentsCount} agents, ${stats.skillsCount} skills such as /new-endpoint, /new-entity and /verify, a ship-pr workflow and lifecycle hooks. Leave it off and no .claude folder ships.`
	)
];
