import type { Feature } from './types.js';

/** All available generator features with their dependencies and metadata. */
export const featureDefinitions: Feature[] = [
	{
		id: 'core',
		name: 'Core',
		description:
			'Clean Architecture skeleton, Result pattern, health checks, PostgreSQL, Aspire orchestration',
		details:
			'Sets up a .NET 10 Web API with Clean Architecture layers (Domain, Application, Infrastructure, WebApi), the Result pattern for error handling, ProblemDetails (RFC 9457) with a stable error code on every response, health check endpoints, PostgreSQL with EF Core, Serilog structured logging with an ActorScope on every request log, CORS, rate limiting, security headers, architecture tests, and .NET Aspire for local dev orchestration with OpenTelemetry. Also ships GitHub Actions CI and Docker validation workflows, Dependabot, issue and PR templates, and project docs (architecture, development, security, before-you-ship, troubleshooting).',
		dependencies: [],
		required: true,
		defaultEnabled: true,
		group: 'core'
	},
	{
		id: 'email',
		name: 'Email (SMTP)',
		description: 'SMTP email service with Liquid template rendering',
		details:
			'Adds a generic email infrastructure with MailKit SMTP, Fluid template engine, and a safe templated sender that swallows transient failures. Includes a shared base layout template. Add this standalone for contact forms or notifications, or let it auto-resolve when Authentication is selected.',
		dependencies: ['core'],
		required: false,
		defaultEnabled: false,
		group: 'infrastructure'
	},
	{
		id: 'auth',
		name: 'Authentication',
		description:
			'Local login, registration, token refresh, roles and permissions, email verification, password reset',
		details:
			'Adds JWT-based authentication in HttpOnly cookies with refresh token rotation (reuse detection with a short grace window for concurrent refreshes), security stamp validation, user registration with email verification, password reset via email links, user profile management, and auth-specific email templates. Includes permission-based authorization with roles scoped to Tenant or Platform and ordered by gapped ranks (seeded at startup), PII masking, a persisted Data Protection key ring, and request logs tagged with the signed-in UserId. Without this, all API endpoints are public.',
		dependencies: ['core', 'email'],
		required: false,
		defaultEnabled: true,
		group: 'core'
	},
	{
		id: '2fa',
		name: 'Two-factor authentication',
		description: 'TOTP-based 2FA with recovery codes',
		details:
			'Adds time-based one-time password (TOTP) support compatible with Google Authenticator, Authy, and similar apps. Includes setup flow with QR code, verification challenge during login, and single-use recovery codes for account recovery.',
		dependencies: ['auth'],
		required: false,
		defaultEnabled: false,
		group: 'authentication'
	},
	{
		id: 'oauth',
		name: 'External OAuth providers',
		description: 'Google, GitHub, Microsoft, and more',
		details:
			'Adds OAuth 2.0 / OpenID Connect login with configurable providers. Users can link multiple external accounts, log in with any linked provider, and manage connections from their profile. Provider credentials are stored encrypted at rest.',
		dependencies: ['auth'],
		required: false,
		defaultEnabled: false,
		group: 'authentication',
		options: [
			{ id: 'google', name: 'Google', defaultEnabled: true },
			{ id: 'github', name: 'GitHub', defaultEnabled: true },
			{ id: 'microsoft', name: 'Microsoft', defaultEnabled: true },
			{ id: 'apple', name: 'Apple', defaultEnabled: true },
			{ id: 'discord', name: 'Discord', defaultEnabled: false },
			{ id: 'facebook', name: 'Facebook', defaultEnabled: false },
			{ id: 'gitlab', name: 'GitLab', defaultEnabled: false },
			{ id: 'linkedin', name: 'LinkedIn', defaultEnabled: false },
			{ id: 'slack', name: 'Slack', defaultEnabled: false },
			{ id: 'twitch', name: 'Twitch', defaultEnabled: false }
		]
	},
	{
		id: 'captcha',
		name: 'Captcha (Turnstile)',
		description: 'Cloudflare Turnstile on register and forgot password',
		details:
			'Adds Cloudflare Turnstile CAPTCHA verification to registration and forgot-password forms. Turnstile is privacy-friendly and typically invisible to users. Requires a free Cloudflare Turnstile site key and secret.',
		dependencies: ['auth'],
		required: false,
		defaultEnabled: false,
		group: 'authentication'
	},
	{
		id: 'jobs',
		name: 'Background jobs',
		description: 'Hangfire job scheduling with PostgreSQL storage',
		details:
			'Adds Hangfire for background job processing with PostgreSQL-backed storage. Includes fire-and-forget jobs, recurring job scheduling with cron expressions and a job management service guarded by a per-job mutation lock. With Authentication selected, also adds an admin API for managing jobs (trigger, pause, resume, remove, restore) and recurring cleanup jobs for expired tokens. With Audit trail selected, every platform job action is audited.',
		dependencies: ['core'],
		required: false,
		defaultEnabled: true,
		group: 'infrastructure'
	},
	{
		id: 'file-storage',
		name: 'File storage',
		description: 'S3-compatible file storage abstraction',
		details:
			'Adds an S3-compatible file storage abstraction that works with AWS S3, RustFS, or any S3-compatible provider. Includes upload, download, and delete operations with configurable bucket and path prefix. Runs RustFS locally via Aspire for zero-config dev setup.',
		dependencies: ['core'],
		required: false,
		defaultEnabled: false,
		group: 'infrastructure'
	},
	{
		id: 'avatars',
		name: 'Avatar uploads',
		description: 'User avatar upload with image processing',
		details:
			'Adds profile avatar upload with server-side image processing (resize, crop to square, format conversion). Avatars are stored as WebP via the file storage abstraction (S3-compatible). Includes upload and remove endpoints with size and format validation.',
		dependencies: ['auth', 'file-storage'],
		required: false,
		defaultEnabled: false,
		group: 'authentication'
	},
	{
		id: 'audit',
		name: 'Audit trail',
		description: 'Audit event logging for security-sensitive actions',
		details:
			'Adds an append-only audit log and an audit service. With Authentication it records security-sensitive actions (logins, password changes, account modifications, and more) and users see their own activity; with the Admin panel it also records admin operations and role changes, viewable per user. Each event captures who performed the action, what was affected (typed targets), the authority scope, and optional JSONB metadata. Without Authentication the table and service are ready for your own events.',
		dependencies: ['core'],
		required: false,
		defaultEnabled: true,
		group: 'infrastructure'
	},
	{
		id: 'admin',
		name: 'Admin panel',
		description: 'User management, role levels, platform administration',
		details:
			'Adds permission-based admin API endpoints for managing users (invite, lock, unlock, delete, verify email, send password reset, assign roles by level, and disable 2FA when two-factor authentication is selected), custom roles (create, edit permissions, delete) and browsing audit logs. Roles are ordered levels: a placement API moves a role relative to others and the server picks the rank, and a per-user role-assignment view lists removable and assignable roles with lock reasons. With the frontend selected, includes a full admin UI with Administration and Platform navigation, a role ladder with a Move dialog and drag and drop, data tables, and role permission editors.',
		dependencies: ['auth', 'audit'],
		required: false,
		defaultEnabled: true,
		group: 'core'
	},
	{
		id: 'aspire',
		name: 'Aspire orchestration',
		description: '.NET Aspire for local dev orchestration with OpenTelemetry',
		details:
			'Included in every project. Aspire orchestrates all services locally with a single command: PostgreSQL, the API, the frontend dev server, and dependencies like RustFS or MailPit. Includes OpenTelemetry for distributed tracing, metrics, and structured logging via the Aspire dashboard.',
		dependencies: ['core'],
		required: true,
		defaultEnabled: true,
		group: 'infrastructure'
	},
	{
		id: 'claude',
		name: 'Claude agent team',
		description:
			'CLAUDE.md, FILEMAP.md, 7 agents, 3 path-scoped rules files, a ship-pr workflow, and 4 lifecycle hooks',
		details:
			'Adds project-specific Claude Code configuration: CLAUDE.md with project rules and conventions, FILEMAP.md for change impact tracking, 7 agents (an engineer, backend, frontend, devops and security reviewers, a UX designer, and a tech writer), 3 path-scoped rules files (backend, frontend, infra), a ship-pr workflow, 4 lifecycle hooks for session checks, auto-formatting and safety gates, and settings.json wiring them. The frontend reviewer, UX designer and frontend rules ship only with the frontend; the security reviewer only with Authentication.',
		dependencies: ['core'],
		required: false,
		defaultEnabled: true,
		group: 'tooling'
	},
	{
		id: 'claude-skills',
		name: 'Claude skills',
		description: '20 Claude Code skills for verification, PRs, releases, and scaffolding',
		details:
			'Adds 20 skills: /verify, /create-pr, /review-pr, /create-issue, /create-release, /review-dependabot, scaffolding for endpoints, entities, pages, permissions, background jobs, email templates, environment variables, rate limits, CI areas and Aspire dependencies, /polish-ui, /gen-types, file storage management, and the security conventions the security reviewer preloads. Skills tied to a feature ship only with it. Includes a local settings example for user overrides.',
		dependencies: ['claude'],
		required: false,
		defaultEnabled: true,
		group: 'tooling'
	},
	{
		id: 'frontend',
		name: 'SvelteKit frontend',
		description: 'SvelteKit reference frontend that adapts to your selected features',
		details:
			'Adds a SvelteKit frontend (Svelte 5) with Tailwind CSS, shadcn-svelte components, i18n (Paraglide), dark/light themes, and a responsive sidebar layout. Includes an API proxy, typed API client with openapi-typescript code generation, backend health monitoring, a command palette, keyboard shortcuts, and form drafts. Pages and components adapt to your selected features. Without auth, ships as a clean dashboard shell.',
		dependencies: ['core'],
		required: false,
		defaultEnabled: true,
		group: 'frontend'
	}
];
