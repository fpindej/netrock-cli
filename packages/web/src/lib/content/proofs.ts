import type { FeatureId } from '@netrock/core';

/**
 * Template paths cited as proof on the site. Every path is checked against
 * `templates/` by the `netrock-stats` Vite plugin: a missing path fails the build.
 * Paths ending in `/` are folders.
 */

const INFRA = 'src/backend/MyProject.Infrastructure/Features';

/** Capability tiles on the home page, in display order. */
export type CapabilityId =
	'auth' | 'admin' | 'backend' | 'jobs-email' | 'files' | 'ops' | 'frontend' | 'claude';

/** Proof links for each capability tile. */
export const capabilityProofs: Record<CapabilityId, string[]> = {
	auth: ['docs/security.md', `${INFRA}/Authentication/`],
	admin: ['src/backend/MyProject.Application/Identity/Constants/AppPermissions.cs'],
	backend: ['docs/architecture.md'],
	'jobs-email': [`${INFRA}/Email/Jobs/EmailDeliveryJob.cs`],
	files: [`${INFRA}/FileStorage/Services/S3FileStorageService.cs`],
	ops: ['src/backend/MyProject.AppHost/Program.cs'],
	frontend: ['docs/features.md'],
	claude: ['.claude/README.md']
};

/** Proof links shown in each feature card's details (1 to 3 per feature). */
export const featureProofs: Record<FeatureId, string[]> = {
	core: ['docs/architecture.md', 'src/backend/MyProject.Shared/Result.cs'],
	email: [`${INFRA}/Email/Services/SmtpEmailService.cs`, `${INFRA}/Email/Templates/`],
	auth: [
		`${INFRA}/Authentication/Services/AuthenticationService.cs`,
		`${INFRA}/Authentication/Services/TokenSessionService.cs`,
		'docs/security.md'
	],
	'2fa': [`${INFRA}/Authentication/Services/TwoFactorService.cs`],
	oauth: [
		`${INFRA}/Authentication/Services/ExternalAuthService.cs`,
		`${INFRA}/Authentication/Services/ExternalProviders/`
	],
	captcha: [`${INFRA}/Captcha/Services/TurnstileCaptchaService.cs`],
	jobs: [`${INFRA}/Jobs/Services/JobManagementService.cs`, `${INFRA}/Jobs/RecurringJobs/`],
	'file-storage': [`${INFRA}/FileStorage/Services/S3FileStorageService.cs`],
	avatars: [`${INFRA}/Avatar/Services/ImageProcessingService.cs`],
	audit: [`${INFRA}/Audit/Services/AuditService.cs`],
	admin: [
		`${INFRA}/Admin/Services/RoleManagementService.cs`,
		`${INFRA}/Admin/Services/PermissionEscalationGuard.cs`
	],
	aspire: ['src/backend/MyProject.AppHost/Program.cs'],
	claude: ['CLAUDE.md', 'FILEMAP.md', '.claude/agents/'],
	'claude-skills': ['.claude/skills/new-endpoint/SKILL.md', '.claude/skills/verify/SKILL.md'],
	frontend: ['src/frontend/README.md', 'docs/features.md']
};

/**
 * GitHub URL of a template path in the NETrock repository at a release tag.
 *
 * @param path - Template path; a trailing `/` marks a folder
 * @param netrockVersion - NETrock release, e.g. `1.6.1`
 */
export function proofUrl(path: string, netrockVersion: string): string {
	const kind = path.endsWith('/') ? 'tree' : 'blob';
	return `https://github.com/fpindej/netrock/${kind}/v${netrockVersion}/${path.replace(/\/$/, '')}`;
}
