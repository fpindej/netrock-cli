# Features

> **Covers:** a catalogue of everything this codebase already ships. **Read this if:** you are evaluating this codebase, or you are about to build something and want to check it does not exist yet (or find an implementation to copy).

**TL;DR**
<!-- @feature 2fa -->
<!-- @feature oauth -->
<!-- @feature admin -->
<!-- @feature jobs -->
<!-- @feature file-storage -->
<!-- @feature audit -->
- **Backend:** cookie sessions, 2FA, 10 OAuth providers, permissions with role levels, admin API, background jobs, email, file storage and an audit trail.
<!-- @end -->
<!-- @feature !audit -->
- **Backend:** Clean Architecture, ProblemDetails errors, rate limiting, health checks and the optional features listed below.
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
- **Backend:** Clean Architecture, ProblemDetails errors, rate limiting, health checks and the optional features listed below.
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
- **Backend:** Clean Architecture, ProblemDetails errors, rate limiting, health checks and the optional features listed below.
<!-- @end -->
<!-- @end -->
<!-- @feature !admin -->
- **Backend:** Clean Architecture, ProblemDetails errors, rate limiting, health checks and the optional features listed below.
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth -->
- **Backend:** Clean Architecture, ProblemDetails errors, rate limiting, health checks and the optional features listed below.
<!-- @end -->
<!-- @end -->
<!-- @feature !2fa -->
- **Backend:** Clean Architecture, ProblemDetails errors, rate limiting, health checks and the optional features listed below.
<!-- @end -->
<!-- @feature frontend -->
<!-- @feature auth -->
<!-- @feature admin -->
- **Frontend:** a SvelteKit reference client with auth pages, an admin UI, a command palette and i18n.
<!-- @end -->
<!-- @feature !admin -->
- **Frontend:** a SvelteKit reference client with auth pages, a command palette and i18n.
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
<!-- @feature admin -->
- **Frontend:** a SvelteKit reference client with an admin UI, a command palette and i18n.
<!-- @end -->
<!-- @feature !admin -->
- **Frontend:** a SvelteKit reference client with a command palette and i18n.
<!-- @end -->
<!-- @end -->
<!-- @end -->
- **Infrastructure:** one-command local stack with Aspire, production Dockerfiles, CI and Dependabot.
- Each row links to the code to copy or the doc that explains it.

## Backend

| Feature | What you get | Where |
|---|---|---|
| **Clean Architecture** | Domain, Application, Infrastructure and WebApi layers. Architecture tests fail `dotnet test` on a broken dependency rule. | [Layers](architecture.md#layers) |
<!-- @feature auth -->
| **Authentication** | JWT in HttpOnly cookies, refresh token rotation with reuse detection, security stamp validation, remember me. | [Sign-in and Sessions](security.md#sign-in-and-sessions) |
<!-- @end -->
<!-- @feature 2fa -->
<!-- @feature admin -->
| **Two-Factor Authentication** | TOTP with QR setup, 10 recovery codes, a challenge flow. Admins can disable it for locked-out users. | [Two-Factor Authentication](security.md#two-factor-authentication) |
<!-- @end -->
<!-- @feature !admin -->
| **Two-Factor Authentication** | TOTP with QR setup, 10 recovery codes, a challenge flow. | [Two-Factor Authentication](security.md#two-factor-authentication) |
<!-- @end -->
<!-- @end -->
<!-- @feature oauth -->
<!-- @feature oauth:google -->
<!-- @feature oauth:github -->
<!-- @feature oauth:microsoft -->
<!-- @feature oauth:apple -->
<!-- @feature oauth:discord -->
<!-- @feature oauth:facebook -->
<!-- @feature oauth:gitlab -->
<!-- @feature oauth:linkedin -->
<!-- @feature oauth:slack -->
<!-- @feature oauth:twitch -->
| **OAuth / External Login** | 10 providers: Google, GitHub, Discord, Apple, Microsoft, Facebook, LinkedIn, GitLab, Slack, Twitch. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @feature !oauth:twitch -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:slack -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:linkedin -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:gitlab -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:facebook -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:discord -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:apple -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:microsoft -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:github -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth:google -->
| **OAuth / External Login** | The providers chosen when the project was generated. Configured in the admin UI, no redeploy. | [External Login (OAuth)](security.md#external-login-oauth) |
<!-- @end -->
<!-- @end -->
<!-- @feature auth -->
| **Authorization and Role Levels** | Atomic permissions per role via `[RequirePermission]`. Roles ordered in levels, Superuser (the platform operator) on top. Custom roles. | [Authorization](security.md#authorization), [`AppPermissions.cs`](../src/backend/MyProject.Application/Identity/Constants/AppPermissions.cs) |
<!-- @end -->
| **Rate Limiting** | Global limit plus registration, auth, sensitive and admin-mutation policies, partitioned by user or IP. | [Rate Limits](security.md#rate-limits) |
<!-- @feature frontend -->
| **Validation** | FluentValidation and Data Annotations, flowing into the OpenAPI spec and generated TypeScript types. | Next to request DTOs in [`WebApi/Features`](../src/backend/MyProject.WebApi/Features) |
<!-- @end -->
<!-- @feature !frontend -->
| **Validation** | FluentValidation and Data Annotations, flowing into the OpenAPI spec. | Next to request DTOs in [`WebApi/Features`](../src/backend/MyProject.WebApi/Features) |
<!-- @end -->
<!-- @feature auth -->
| **Caching** | In-process HybridCache with stampede protection; an EF Core interceptor invalidates user entries. | [`Infrastructure/Caching`](../src/backend/MyProject.Infrastructure/Caching) |
<!-- @end -->
| **Database** | PostgreSQL with EF Core. `BaseEntity` gives entities you add soft delete, audit fields and a query filter<!-- @feature !auth -->; nothing fills the audit fields automatically yet<!-- @end -->. | [`BaseEntity.cs`](../src/backend/MyProject.Domain/Entities/BaseEntity.cs) |
<!-- @feature audit -->
| **Audit Trail** | Append-only events with JSONB metadata<!-- @feature admin -->, a per-user admin view and a self activity log<!-- @end --><!-- @feature auth+!admin --> and a self activity log<!-- @end --><!-- @feature !auth -->; `IAuditService` is ready for the events you add<!-- @end -->. | [Data Protection & Audit](security.md#data-protection--audit), [`AuditActions.cs`](../src/backend/MyProject.Application/Features/Audit/AuditActions.cs) |
<!-- @end -->
| **API Documentation** | OpenAPI spec and Scalar UI, with schema and camelCase query transformers. | [`Features/OpenApi`](../src/backend/MyProject.WebApi/Features/OpenApi) |
| **Error Handling** | `Result` for business logic; every error is ProblemDetails ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)) with a stable `code`. | [`Result.cs`](../src/backend/MyProject.Shared/Result.cs) |
<!-- @feature auth -->
<!-- @feature jobs -->
| **Logging** | Serilog bridged to OpenTelemetry. Request logs carry `ActorScope` and, for signed-in callers, `UserId`; recurring job logs carry `ActorScope` `system`. | [`Infrastructure/Logging`](../src/backend/MyProject.Infrastructure/Logging) |
<!-- @end -->
<!-- @feature !jobs -->
| **Logging** | Serilog bridged to OpenTelemetry. Request logs carry `ActorScope` and, for signed-in callers, `UserId`. | [`Infrastructure/Logging`](../src/backend/MyProject.Infrastructure/Logging) |
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
<!-- @feature jobs -->
| **Logging** | Serilog bridged to OpenTelemetry. | [`Infrastructure/Logging`](../src/backend/MyProject.Infrastructure/Logging) |
<!-- @end -->
<!-- @feature !jobs -->
| **Logging** | Serilog bridged to OpenTelemetry. | [`Infrastructure/Logging`](../src/backend/MyProject.Infrastructure/Logging) |
<!-- @end -->
<!-- @end -->
<!-- @feature auth -->
<!-- @feature captcha -->
<!-- @feature avatars -->
<!-- @feature oauth -->
| **Account Management** | Registration with CAPTCHA, email verification, password reset, profile and avatar, account deletion, connected OAuth accounts, password setup for OAuth-only users. | [`Features/Authentication`](../src/backend/MyProject.WebApi/Features/Authentication), [`Features/Users`](../src/backend/MyProject.WebApi/Features/Users) |
<!-- @end -->
<!-- @feature !oauth -->
| **Account Management** | Registration with CAPTCHA, email verification, password reset, profile and avatar, account deletion. | [`Features/Authentication`](../src/backend/MyProject.WebApi/Features/Authentication), [`Features/Users`](../src/backend/MyProject.WebApi/Features/Users) |
<!-- @end -->
<!-- @end -->
<!-- @feature !avatars -->
<!-- @feature oauth -->
| **Account Management** | Registration with CAPTCHA, email verification, password reset, profile, account deletion, connected OAuth accounts, password setup for OAuth-only users. | [`Features/Authentication`](../src/backend/MyProject.WebApi/Features/Authentication), [`Features/Users`](../src/backend/MyProject.WebApi/Features/Users) |
<!-- @end -->
<!-- @feature !oauth -->
| **Account Management** | Registration with CAPTCHA, email verification, password reset, profile, account deletion. | [`Features/Authentication`](../src/backend/MyProject.WebApi/Features/Authentication), [`Features/Users`](../src/backend/MyProject.WebApi/Features/Users) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !captcha -->
<!-- @feature avatars -->
<!-- @feature oauth -->
| **Account Management** | Registration, email verification, password reset, profile and avatar, account deletion, connected OAuth accounts, password setup for OAuth-only users. | [`Features/Authentication`](../src/backend/MyProject.WebApi/Features/Authentication), [`Features/Users`](../src/backend/MyProject.WebApi/Features/Users) |
<!-- @end -->
<!-- @feature !oauth -->
| **Account Management** | Registration, email verification, password reset, profile and avatar, account deletion. | [`Features/Authentication`](../src/backend/MyProject.WebApi/Features/Authentication), [`Features/Users`](../src/backend/MyProject.WebApi/Features/Users) |
<!-- @end -->
<!-- @end -->
<!-- @feature !avatars -->
<!-- @feature oauth -->
| **Account Management** | Registration, email verification, password reset, profile, account deletion, connected OAuth accounts, password setup for OAuth-only users. | [`Features/Authentication`](../src/backend/MyProject.WebApi/Features/Authentication), [`Features/Users`](../src/backend/MyProject.WebApi/Features/Users) |
<!-- @end -->
<!-- @feature !oauth -->
| **Account Management** | Registration, email verification, password reset, profile, account deletion. | [`Features/Authentication`](../src/backend/MyProject.WebApi/Features/Authentication), [`Features/Users`](../src/backend/MyProject.WebApi/Features/Users) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature admin -->
<!-- @feature 2fa -->
<!-- @feature jobs -->
<!-- @feature oauth -->
| **Admin Panel API** | Users, role assignment, custom roles, 2FA management. Per-role authority for the caller (can manage, lock reason, missing and grantable permissions, allowed rank range) and the caller's own rank. Moving a role relative to other roles (the server picks the rank and makes room). Per-user role-assignment view (rank relation, removable and assignable roles with lock reasons). Superuser only: background jobs and OAuth providers. | [`WebApi/Features/Admin`](../src/backend/MyProject.WebApi/Features/Admin) |
<!-- @end -->
<!-- @feature !oauth -->
| **Admin Panel API** | Users, role assignment, custom roles, 2FA management. Per-role authority for the caller (can manage, lock reason, missing and grantable permissions, allowed rank range) and the caller's own rank. Moving a role relative to other roles (the server picks the rank and makes room). Per-user role-assignment view (rank relation, removable and assignable roles with lock reasons). Superuser only: background jobs. | [`WebApi/Features/Admin`](../src/backend/MyProject.WebApi/Features/Admin) |
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature oauth -->
| **Admin Panel API** | Users, role assignment, custom roles, 2FA management. Per-role authority for the caller (can manage, lock reason, missing and grantable permissions, allowed rank range) and the caller's own rank. Moving a role relative to other roles (the server picks the rank and makes room). Per-user role-assignment view (rank relation, removable and assignable roles with lock reasons). Superuser only: OAuth providers. | [`WebApi/Features/Admin`](../src/backend/MyProject.WebApi/Features/Admin) |
<!-- @end -->
<!-- @feature !oauth -->
| **Admin Panel API** | Users, role assignment, custom roles, 2FA management. Per-role authority for the caller (can manage, lock reason, missing and grantable permissions, allowed rank range) and the caller's own rank. Moving a role relative to other roles (the server picks the rank and makes room). Per-user role-assignment view (rank relation, removable and assignable roles with lock reasons). | [`WebApi/Features/Admin`](../src/backend/MyProject.WebApi/Features/Admin) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !2fa -->
<!-- @feature jobs -->
<!-- @feature oauth -->
| **Admin Panel API** | Users, role assignment, custom roles. Per-role authority for the caller (can manage, lock reason, missing and grantable permissions, allowed rank range) and the caller's own rank. Moving a role relative to other roles (the server picks the rank and makes room). Per-user role-assignment view (rank relation, removable and assignable roles with lock reasons). Superuser only: background jobs and OAuth providers. | [`WebApi/Features/Admin`](../src/backend/MyProject.WebApi/Features/Admin) |
<!-- @end -->
<!-- @feature !oauth -->
| **Admin Panel API** | Users, role assignment, custom roles. Per-role authority for the caller (can manage, lock reason, missing and grantable permissions, allowed rank range) and the caller's own rank. Moving a role relative to other roles (the server picks the rank and makes room). Per-user role-assignment view (rank relation, removable and assignable roles with lock reasons). Superuser only: background jobs. | [`WebApi/Features/Admin`](../src/backend/MyProject.WebApi/Features/Admin) |
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature oauth -->
| **Admin Panel API** | Users, role assignment, custom roles. Per-role authority for the caller (can manage, lock reason, missing and grantable permissions, allowed rank range) and the caller's own rank. Moving a role relative to other roles (the server picks the rank and makes room). Per-user role-assignment view (rank relation, removable and assignable roles with lock reasons). Superuser only: OAuth providers. | [`WebApi/Features/Admin`](../src/backend/MyProject.WebApi/Features/Admin) |
<!-- @end -->
<!-- @feature !oauth -->
| **Admin Panel API** | Users, role assignment, custom roles. Per-role authority for the caller (can manage, lock reason, missing and grantable permissions, allowed rank range) and the caller's own rank. Moving a role relative to other roles (the server picks the rank and makes room). Per-user role-assignment view (rank relation, removable and assignable roles with lock reasons). | [`WebApi/Features/Admin`](../src/backend/MyProject.WebApi/Features/Admin) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature jobs -->
<!-- @feature audit -->
| **Background Jobs** | Hangfire on PostgreSQL: recurring (`IRecurringJobDefinition`) and fire-and-forget jobs. Trigger, pause, resume, remove and restore are audited. | [`Features/Jobs`](../src/backend/MyProject.Infrastructure/Features/Jobs) |
<!-- @end -->
<!-- @feature !audit -->
| **Background Jobs** | Hangfire on PostgreSQL: recurring (`IRecurringJobDefinition`) and fire-and-forget jobs. | [`Features/Jobs`](../src/backend/MyProject.Infrastructure/Features/Jobs) |
<!-- @end -->
<!-- @end -->
<!-- @feature email -->
<!-- @feature jobs -->
| **Email** | MailKit SMTP and Fluid (Liquid) templates. With jobs enabled, sends retry through Hangfire (up to 5 retries, 30 s to 1 h apart). | [`Email/Templates`](../src/backend/MyProject.Infrastructure/Features/Email/Templates) |
<!-- @end -->
<!-- @feature !jobs -->
| **Email** | MailKit SMTP and Fluid (Liquid) templates. | [`Email/Templates`](../src/backend/MyProject.Infrastructure/Features/Email/Templates) |
<!-- @end -->
<!-- @end -->
<!-- @feature file-storage -->
| **File Storage** | S3-compatible storage behind `IFileStorageService`: RustFS locally, any S3 provider in production. | [`IFileStorageService.cs`](../src/backend/MyProject.Application/Features/FileStorage/IFileStorageService.cs) |
<!-- @end -->
<!-- @feature auth -->
| **PII Compliance** | `users.view_pii` gates personal data; without it emails and phones are masked server-side. | [PII Compliance](security.md#pii-compliance) |
<!-- @end -->
| **Health Checks** | `/health`, `/health/ready` and `/health/live` endpoints. | [Monitoring](before-you-ship.md#monitoring) |
<!-- @feature admin -->
| **Search** | User search with pagination; the PostgreSQL trigram `similarity` function is registered for your queries. | [`StringExtensions.cs`](../src/backend/MyProject.Infrastructure/Persistence/Extensions/StringExtensions.cs) |
<!-- @end -->
<!-- @feature !admin -->
| **Search** | The PostgreSQL trigram `similarity` function is registered for your queries. | [`StringExtensions.cs`](../src/backend/MyProject.Infrastructure/Persistence/Extensions/StringExtensions.cs) |
<!-- @end -->
<!-- @feature auth -->
| **Testing** | Unit, Component, API integration and Architecture test projects. | [Testing](architecture.md#testing) |
<!-- @end -->
<!-- @feature !auth -->
| **Testing** | Unit and Architecture test projects. | [Testing](architecture.md#testing) |
<!-- @end -->

<!-- @feature frontend -->
## Frontend

| Feature | What you get | Where |
|---|---|---|
<!-- @feature claude -->
| **Svelte 5 Runes** | `$state`, `$derived` and `$effect`; no legacy stores, no `export let`. | [Frontend rules](../.claude/rules/frontend.md) |
<!-- @end -->
<!-- @feature !claude -->
| **Svelte 5 Runes** | `$state`, `$derived` and `$effect`; no legacy stores, no `export let`. | [`src/frontend`](../src/frontend) |
<!-- @end -->
| **Type-Safe API Client** | Types generated from the OpenAPI spec; a backend contract change breaks the build, not your users. | [`lib/api`](../src/frontend/src/lib/api) |
| **shadcn-svelte UI** | Components on bits-ui primitives, themed with CSS variables and Tailwind CSS 4. | [`components/ui`](../src/frontend/src/lib/components/ui) |
| **Command Palette** | Cmd+K / Ctrl+K navigation limited to pages you can access. Shift+? opens shortcut help. | [`CommandPalette.svelte`](../src/frontend/src/lib/components/layout/CommandPalette.svelte) |
<!-- @feature oauth -->
| **OAuth Login** | Buttons for enabled providers, the redirect flow and connected accounts in settings. | [`components/oauth`](../src/frontend/src/lib/components/oauth) |
<!-- @end -->
<!-- @feature 2fa -->
| **Two-Factor Authentication UI** | QR setup wizard, auto-submitting code input, copyable recovery codes, confirm before disabling. | [`components/settings`](../src/frontend/src/lib/components/settings) |
<!-- @end -->
<!-- @feature auth -->
| **Automatic Token Refresh** | On 401 it refreshes and retries; concurrent requests share one refresh. | [`auth/middleware.ts`](../src/frontend/src/lib/auth/middleware.ts) |
<!-- @end -->
| **BFF Proxy** | Server-side `/api/*` proxy: cookies, origin (CSRF) check, header allowlist, `X-Forwarded-For`. | [`routes/api/[...path]`](<../src/frontend/src/routes/api/[...path]/+server.ts>) |
| **i18n** | Paraglide JS with type-safe keys, SSR and Accept-Language detection. Per-feature message files. | [Adding a Locale](development.md#adding-a-locale) |
| **Security Headers** | CSP with nonces, X-Frame-Options, Referrer-Policy, Permissions-Policy; HSTS outside development. | [`svelte.config.js`](../src/frontend/svelte.config.js) (CSP), [`hooks.server.ts`](../src/frontend/src/hooks.server.ts) |
<!-- @feature auth -->
| **Permission Guards** | Route guards, a permission-filtered nav and conditional rendering. | [`utils/permissions.ts`](../src/frontend/src/lib/utils/permissions.ts) |
<!-- @end -->
| **UX Polish** | Light, dark and system themes, mobile-first layout, 44px touch targets, skeletons, rate-limit cooldowns, toasts. | [`components/layout`](../src/frontend/src/lib/components/layout), [`components/ui`](../src/frontend/src/lib/components/ui), [`lib/state`](../src/frontend/src/lib/state) |
<!-- @feature admin -->
<!-- @feature jobs -->
<!-- @feature oauth -->
| **Admin UI** | Administration (users, roles) and Platform (jobs, OAuth providers) sections, with PII masking and a per-user audit trail. Roles show as ordered levels, not rank numbers, and custom roles move by choosing a place relative to other roles, or with a mouse by dragging onto a new level or a level to join. Role detail states the role's position in words, with a Move button and one read-only API rank. User detail assigns roles by level, showing how your highest role compares with the user's and why a locked role cannot be assigned. | [`components/admin`](../src/frontend/src/lib/components/admin) |
<!-- @end -->
<!-- @feature !oauth -->
| **Admin UI** | Administration (users, roles) and Platform (jobs) sections, with PII masking and a per-user audit trail. Roles show as ordered levels, not rank numbers, and custom roles move by choosing a place relative to other roles, or with a mouse by dragging onto a new level or a level to join. Role detail states the role's position in words, with a Move button and one read-only API rank. User detail assigns roles by level, showing how your highest role compares with the user's and why a locked role cannot be assigned. | [`components/admin`](../src/frontend/src/lib/components/admin) |
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature oauth -->
| **Admin UI** | Administration (users, roles) and Platform (OAuth providers) sections, with PII masking and a per-user audit trail. Roles show as ordered levels, not rank numbers, and custom roles move by choosing a place relative to other roles, or with a mouse by dragging onto a new level or a level to join. Role detail states the role's position in words, with a Move button and one read-only API rank. User detail assigns roles by level, showing how your highest role compares with the user's and why a locked role cannot be assigned. | [`components/admin`](../src/frontend/src/lib/components/admin) |
<!-- @end -->
<!-- @feature !oauth -->
| **Admin UI** | Administration (users, roles), with PII masking and a per-user audit trail. Roles show as ordered levels, not rank numbers, and custom roles move by choosing a place relative to other roles, or with a mouse by dragging onto a new level or a level to join. Role detail states the role's position in words, with a Move button and one read-only API rank. User detail assigns roles by level, showing how your highest role compares with the user's and why a locked role cannot be assigned. | [`components/admin`](../src/frontend/src/lib/components/admin) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature avatars -->
| **Avatar Upload** | Drag-and-drop with crop and preview. The server caps the longest side at 512 px and stores WebP in S3. | [`components/profile`](../src/frontend/src/lib/components/profile) |
<!-- @end -->
<!-- @feature auth -->
<!-- @feature captcha -->
| **Auth Pages** | Login with an API health indicator, registration and forgot password with CAPTCHA, reset password and email verification. Registration keeps a names-only draft for 30 minutes. | [`components/auth`](../src/frontend/src/lib/components/auth) |
<!-- @end -->
<!-- @feature !captcha -->
| **Auth Pages** | Login with an API health indicator, registration, forgot password, reset password and email verification. Registration keeps a names-only draft for 30 minutes. | [`components/auth`](../src/frontend/src/lib/components/auth) |
<!-- @end -->
<!-- @end -->

<!-- @end -->
## Infrastructure & DevOps

| Feature | What you get | Where |
|---|---|---|
<!-- @feature frontend -->
<!-- @feature file-storage -->
<!-- @feature email -->
| **Aspire Local Dev** | One `dotnet run` starts the API, SvelteKit, PostgreSQL, RustFS, MailPit and the Aspire Dashboard. | [Local Development (Aspire)](development.md#local-development-aspire) |
<!-- @end -->
<!-- @feature !email -->
| **Aspire Local Dev** | One `dotnet run` starts the API, SvelteKit, PostgreSQL, RustFS and the Aspire Dashboard. | [Local Development (Aspire)](development.md#local-development-aspire) |
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature email -->
| **Aspire Local Dev** | One `dotnet run` starts the API, SvelteKit, PostgreSQL, MailPit and the Aspire Dashboard. | [Local Development (Aspire)](development.md#local-development-aspire) |
<!-- @end -->
<!-- @feature !email -->
| **Aspire Local Dev** | One `dotnet run` starts the API, SvelteKit, PostgreSQL and the Aspire Dashboard. | [Local Development (Aspire)](development.md#local-development-aspire) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !frontend -->
<!-- @feature file-storage -->
<!-- @feature email -->
| **Aspire Local Dev** | One `dotnet run` starts the API, PostgreSQL, RustFS, MailPit and the Aspire Dashboard. | [Local Development (Aspire)](development.md#local-development-aspire) |
<!-- @end -->
<!-- @feature !email -->
| **Aspire Local Dev** | One `dotnet run` starts the API, PostgreSQL, RustFS and the Aspire Dashboard. | [Local Development (Aspire)](development.md#local-development-aspire) |
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature email -->
| **Aspire Local Dev** | One `dotnet run` starts the API, PostgreSQL, MailPit and the Aspire Dashboard. | [Local Development (Aspire)](development.md#local-development-aspire) |
<!-- @end -->
<!-- @feature !email -->
| **Aspire Local Dev** | One `dotnet run` starts the API, PostgreSQL and the Aspire Dashboard. | [Local Development (Aspire)](development.md#local-development-aspire) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature frontend -->
| **Production Docker** | Multi-stage Dockerfiles for API and frontend, non-root users; the API image includes a HealthProbe binary. | [API Dockerfile](../src/backend/MyProject.WebApi/Dockerfile), [frontend Dockerfile](../src/frontend/Dockerfile) |
<!-- @end -->
<!-- @feature !frontend -->
| **Production Docker** | Multi-stage Dockerfile for the API, non-root user; the image includes a HealthProbe binary. | [API Dockerfile](../src/backend/MyProject.WebApi/Dockerfile) |
<!-- @end -->
| **Project Initialization** | A one-time init script (macOS, Linux, Windows) renamed the solution, set the ports, generated the dev secrets<!-- @feature auth --> and seed credentials<!-- @end -->, and created the initial migration, then removed itself. | Removed after init |
<!-- @feature frontend -->
| **CI Pipeline** | GitHub Actions with path filters, so backend-only PRs skip frontend checks and vice versa. ReportGenerator coverage. | [`ci.yml`](../.github/workflows/ci.yml) |
<!-- @end -->
<!-- @feature !frontend -->
| **CI Pipeline** | GitHub Actions with path filters and ReportGenerator coverage. | [`ci.yml`](../.github/workflows/ci.yml) |
<!-- @end -->
<!-- @feature frontend -->
| **Docker Validation** | CI builds the API or frontend image, with layer caching, when its Dockerfile or dependencies change. | [`docker.yml`](../.github/workflows/docker.yml) |
<!-- @end -->
<!-- @feature !frontend -->
| **Docker Validation** | CI builds the API image, with layer caching, when its Dockerfile or dependencies change. | [`docker.yml`](../.github/workflows/docker.yml) |
<!-- @end -->
<!-- @feature frontend -->
| **Dependabot** | Weekly NuGet, npm and GitHub Actions updates; NuGet and npm minor and patch updates are grouped. | [`dependabot.yml`](../.github/dependabot.yml) |
<!-- @end -->
<!-- @feature !frontend -->
| **Dependabot** | Weekly NuGet and GitHub Actions updates; NuGet minor and patch updates are grouped. | [`dependabot.yml`](../.github/dependabot.yml) |
<!-- @end -->
| **Environment Config** | `appsettings.json` defines every option, `appsettings.Development.json` holds dev values, env vars override both. | [Configuration](development.md#configuration) |
| **Production Hardening** | Dev config stripped from images, reverse proxy trust, and a startup failure on `AllowAllOrigins=true` outside Development. | [Must Do](before-you-ship.md#must-do) |
<!-- @feature claude -->
<!-- @feature claude-skills -->
<!-- @feature frontend -->
<!-- @feature admin -->
<!-- @feature jobs -->
<!-- @feature file-storage -->
| **Claude Code** | 19 skills, path-scoped convention rules, 7 agents (an engineer, five reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature claude-skills -->
| **Claude Code** | Skills, path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @feature !claude-skills -->
| **Claude Code** | Path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature claude-skills -->
| **Claude Code** | Skills, path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @feature !claude-skills -->
| **Claude Code** | Path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !admin -->
<!-- @feature claude-skills -->
| **Claude Code** | Skills, path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @feature !claude-skills -->
| **Claude Code** | Path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !frontend -->
<!-- @feature claude-skills -->
| **Claude Code** | Skills, path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @feature !claude-skills -->
| **Claude Code** | Path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !claude-skills -->
<!-- @feature claude-skills -->
| **Claude Code** | Skills, path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @feature !claude-skills -->
| **Claude Code** | Path-scoped convention rules, agents (an engineer, reviewers, a tech writer), a `ship-pr` workflow and lifecycle hooks. | [`.claude/README.md`](../.claude/README.md) |
<!-- @end -->
<!-- @end -->
<!-- @end -->

Back to the [README](../README.md) / [docs index](../README.md#documentation).
