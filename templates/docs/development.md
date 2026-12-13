# Development

> **Covers:** running the app locally, the daily change loop, and adding features. **Read this if:** you have an initialized project and want to run, change, extend and verify it.

**TL;DR**
- One command starts everything: `dotnet run --project src/backend/MyProject.AppHost`. All ports derive from one base port (default 13000).
- The API has no file watcher: after backend changes, use the `api` resource's Rebuild command in the Aspire Dashboard.
<!-- @feature frontend -->
- Changed an entity? Add a migration. Changed an endpoint or DTO? Run `pnpm run api:generate`.
<!-- @end -->
<!-- @feature !frontend -->
- Changed an entity? Add a migration.
<!-- @end -->
- Run the [verify commands](#verify-before-a-pr) before you open a PR.
- Deploying? See [Before You Ship](before-you-ship.md).

The daily development loop: initialize once, then change, rebuild<!-- @feature frontend -->, regenerate<!-- @end --> and check.

```mermaid
flowchart TB
    init["Run init script once"] --> run["Run AppHost"]
    run --> code[Change code]
    code --> mig["Entity changed?<br/>dotnet ef migrations add"]
    mig --> rebuild["Backend changed?<br/>Rebuild api in the Dashboard"]
<!-- @feature frontend -->
    rebuild --> gen["API changed?<br/>pnpm run api:generate"]
    gen --> verify["Run all checks"]
<!-- @end -->
<!-- @feature !frontend -->
    rebuild --> verify["Run all checks"]
<!-- @end -->
    verify -- "more changes" --> code
    verify -- done --> pr[Open a PR]
```

<!-- @feature frontend -->
If an entity changed, add a migration; after backend changes, rebuild `api` in the Dashboard; if the API changed, run `pnpm run api:generate`; then run the [checks](#verify-before-a-pr).
<!-- @end -->
<!-- @feature !frontend -->
If an entity changed, add a migration; after backend changes, rebuild `api` in the Dashboard; then run the [checks](#verify-before-a-pr).
<!-- @end -->

<!-- @feature claude-skills -->
## Adding a Feature

<!-- @feature frontend+auth -->
Use these Claude Code skills; run each as a slash command. For a full feature, chain `/new-entity`, `/new-endpoint`, `/gen-types` and `/new-page`.
<!-- @end -->
<!-- @feature frontend+!auth -->
Use these Claude Code skills; run each as a slash command. For a full feature, chain `/new-entity`, `/new-endpoint` and `/new-page`, regenerating the [frontend API types](#frontend-api-types) after the endpoint.
<!-- @end -->
<!-- @feature !frontend -->
Use these Claude Code skills; run each as a slash command. For a full feature, chain `/new-entity` and `/new-endpoint`.
<!-- @end -->

| Skill | What it does |
|---|---|
| [`/new-entity`](../.claude/skills/new-entity/SKILL.md) | Create a backend entity with EF Core configuration and migration |
| [`/new-endpoint`](../.claude/skills/new-endpoint/SKILL.md) | Add an API endpoint to an existing feature controller |
<!-- @feature frontend -->
| [`/new-page`](../.claude/skills/new-page/SKILL.md) | Create a frontend page with routing, i18n, and navigation |
<!-- @end -->
<!-- @feature auth -->
<!-- @feature frontend -->
| [`/add-permission`](../.claude/skills/add-permission/SKILL.md) | Add a permission constant across backend and frontend |
<!-- @end -->
<!-- @feature !frontend -->
| [`/add-permission`](../.claude/skills/add-permission/SKILL.md) | Add a permission constant to the backend |
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
<!-- @end -->
<!-- @feature auth+frontend -->
| [`/gen-types`](../.claude/skills/gen-types/SKILL.md) | Regenerate frontend API types from the backend OpenAPI spec |
<!-- @end -->

<!-- @feature frontend -->
<!-- @feature admin -->
<!-- @feature jobs -->
<!-- @feature file-storage -->
Other skills: `/verify` runs the checks for the stacks that changed, `/polish-ui` builds or polishes a UI surface with real-browser verification, `/create-pr` opens a PR, `/review-pr` reviews one. Type `/` to list them all (19, plus the template-only `/init-verify`). Conventions load from the path-scoped rules in [`.claude/rules/`](../.claude/rules/); see [`.claude/README.md`](../.claude/README.md) for agents and hooks. Where code lives: [Architecture](architecture.md).
<!-- @end -->
<!-- @feature !file-storage -->
Other skills: `/verify` runs the checks for the stacks that changed, `/create-pr` opens a PR, `/review-pr` reviews one. Type `/` to list them all. Conventions load from the path-scoped rules in [`.claude/rules/`](../.claude/rules/); see [`.claude/README.md`](../.claude/README.md) for agents and hooks. Where code lives: [Architecture](architecture.md).
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
Other skills: `/verify` runs the checks for the stacks that changed, `/create-pr` opens a PR, `/review-pr` reviews one. Type `/` to list them all. Conventions load from the path-scoped rules in [`.claude/rules/`](../.claude/rules/); see [`.claude/README.md`](../.claude/README.md) for agents and hooks. Where code lives: [Architecture](architecture.md).
<!-- @end -->
<!-- @end -->
<!-- @feature !admin -->
Other skills: `/verify` runs the checks for the stacks that changed, `/create-pr` opens a PR, `/review-pr` reviews one. Type `/` to list them all. Conventions load from the path-scoped rules in [`.claude/rules/`](../.claude/rules/); see [`.claude/README.md`](../.claude/README.md) for agents and hooks. Where code lives: [Architecture](architecture.md).
<!-- @end -->
<!-- @end -->
<!-- @feature !frontend -->
Other skills: `/verify` runs the checks for the stacks that changed, `/create-pr` opens a PR, `/review-pr` reviews one. Type `/` to list them all. Conventions load from the path-scoped rules in [`.claude/rules/`](../.claude/rules/); see [`.claude/README.md`](../.claude/README.md) for agents and hooks. Where code lives: [Architecture](architecture.md).
<!-- @end -->

<!-- @end -->
## Local Development (Aspire)

From the repository root:

```bash
dotnet run --project src/backend/MyProject.AppHost
```

<!-- @feature file-storage -->
<!-- @feature email -->
<!-- @feature frontend -->
This starts PostgreSQL (with pgAdmin), RustFS (S3-compatible storage), MailPit (catches all outgoing email), the API and the SvelteKit dev server. The Aspire Dashboard URL appears in the console; the Dashboard links every service, including the API docs.
<!-- @end -->
<!-- @feature !frontend -->
This starts PostgreSQL (with pgAdmin), RustFS (S3-compatible storage), MailPit (catches all outgoing email) and the API. The Aspire Dashboard URL appears in the console; the Dashboard links every service, including the API docs.
<!-- @end -->
<!-- @end -->
<!-- @feature !email -->
<!-- @feature frontend -->
This starts PostgreSQL (with pgAdmin), RustFS (S3-compatible storage), the API and the SvelteKit dev server. The Aspire Dashboard URL appears in the console; the Dashboard links every service, including the API docs.
<!-- @end -->
<!-- @feature !frontend -->
This starts PostgreSQL (with pgAdmin), RustFS (S3-compatible storage) and the API. The Aspire Dashboard URL appears in the console; the Dashboard links every service, including the API docs.
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature email -->
<!-- @feature frontend -->
This starts PostgreSQL (with pgAdmin), MailPit (catches all outgoing email), the API and the SvelteKit dev server. The Aspire Dashboard URL appears in the console; the Dashboard links every service, including the API docs.
<!-- @end -->
<!-- @feature !frontend -->
This starts PostgreSQL (with pgAdmin), MailPit (catches all outgoing email) and the API. The Aspire Dashboard URL appears in the console; the Dashboard links every service, including the API docs.
<!-- @end -->
<!-- @end -->
<!-- @feature !email -->
<!-- @feature frontend -->
This starts PostgreSQL (with pgAdmin), the API and the SvelteKit dev server. The Aspire Dashboard URL appears in the console; the Dashboard links every service, including the API docs.
<!-- @end -->
<!-- @feature !frontend -->
This starts PostgreSQL (with pgAdmin) and the API. The Aspire Dashboard URL appears in the console; the Dashboard links every service, including the API docs.
<!-- @end -->
<!-- @end -->
<!-- @end -->

### First run

- **Aspire CLI is pinned** (`AspireCliInvocationMode=DnxPinned`), so a global `aspire` on your PATH is never used. The first build downloads it through `dnx` and needs network access to nuget.org. If it fails, see [First AppHost build is slow or fails with `ASPIRE009`](troubleshooting.md#first-apphost-build-is-slow-or-fails-with-aspire009).
- **Dashboard login token.** The Dashboard requires a login token. The sign-in link that carries it is printed in the console when the AppHost starts.

### Services and ports

Aspire resources, their ports (offsets from the base frontend port) and start order. Dashed resources run only in local run mode.

```mermaid
flowchart LR
<!-- @feature frontend -->
    frontend["frontend<br/>SvelteKit via pnpm<br/>:BASE"]
<!-- @end -->
    api["api<br/>.NET WebApi<br/>:BASE+2"]
    db[("db<br/>PostgreSQL<br/>:BASE+4")]
    pgadmin["pgAdmin<br/>:BASE+3"]
<!-- @feature file-storage -->
    storage[("storage<br/>RustFS<br/>:BASE+5, console :BASE+6")]
<!-- @end -->
<!-- @feature email -->
    mailpit["mailpit<br/>SMTP :BASE+7, UI :BASE+8"]
<!-- @end -->

<!-- @feature frontend -->
    frontend -- "API_URL, waits for" --> api
<!-- @end -->
    api -- "connection string, waits for" --> db
<!-- @feature file-storage -->
    api -- "FileStorage__*, waits for" --> storage
<!-- @end -->
<!-- @feature email -->
    api -- "Email__Smtp__*, waits for" --> mailpit
<!-- @end -->
    pgadmin -. "browses" .-> db

    classDef optional stroke-dasharray: 5 5
<!-- @feature email -->
    class pgadmin,mailpit optional
<!-- @end -->
<!-- @feature !email -->
    class pgadmin optional
<!-- @end -->
```

<!-- @feature file-storage -->
<!-- @feature email -->
<!-- @feature frontend -->
The API waits for PostgreSQL, RustFS and MailPit before it starts. The frontend waits for the API and gets its address through `API_URL`. pgAdmin and MailPit run only in local run mode.
<!-- @end -->
<!-- @feature !frontend -->
The API waits for PostgreSQL, RustFS and MailPit before it starts. pgAdmin and MailPit run only in local run mode.
<!-- @end -->
<!-- @end -->
<!-- @feature !email -->
<!-- @feature frontend -->
The API waits for PostgreSQL and RustFS before it starts. The frontend waits for the API and gets its address through `API_URL`. pgAdmin runs only in local run mode.
<!-- @end -->
<!-- @feature !frontend -->
The API waits for PostgreSQL and RustFS before it starts. pgAdmin runs only in local run mode.
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature email -->
<!-- @feature frontend -->
The API waits for PostgreSQL and MailPit before it starts. The frontend waits for the API and gets its address through `API_URL`. pgAdmin and MailPit run only in local run mode.
<!-- @end -->
<!-- @feature !frontend -->
The API waits for PostgreSQL and MailPit before it starts. pgAdmin and MailPit run only in local run mode.
<!-- @end -->
<!-- @end -->
<!-- @feature !email -->
<!-- @feature frontend -->
The API waits for PostgreSQL before it starts. The frontend waits for the API and gets its address through `API_URL`. pgAdmin runs only in local run mode.
<!-- @end -->
<!-- @feature !frontend -->
The API waits for PostgreSQL before it starts. pgAdmin runs only in local run mode.
<!-- @end -->
<!-- @end -->
<!-- @end -->

Init picks the base port (default 13000). Every service lives at an offset from it, so the stack uses base to base + 10. The three Aspire ports are set in `src/backend/MyProject.AppHost/Properties/launchSettings.json`; the rest derive from `Ports` in the AppHost `appsettings.json`:

| Offset | Default | Service |
|---|---|---|
<!-- @feature frontend -->
| +0 | 13000 | Frontend |
<!-- @end -->
| +1 | 13001 | Aspire Dashboard (`https://localhost:13001`) |
| +2 | 13002 | API |
| +3 | 13003 | pgAdmin |
| +4 | 13004 | PostgreSQL |
<!-- @feature file-storage -->
| +5 | 13005 | RustFS (S3 API) |
| +6 | 13006 | RustFS Console |
<!-- @end -->
<!-- @feature email -->
| +7 | 13007 | MailPit SMTP |
| +8 | 13008 | MailPit web UI |
<!-- @end -->
| +9 | 13009 | Aspire Dashboard OTLP endpoint |
| +10 | 13010 | Aspire resource service |

Port conflicts show up when the AppHost starts: see [Port already in use](troubleshooting.md#port-already-in-use).

### Working on the API

There is no file watcher: after you change API code, use the `api` resource's Rebuild command in the Dashboard.

To debug in Rider or Visual Studio, launch the AppHost project from your IDE. The AppHost starts the API as a separate process (`AddDotnetProject`), so breakpoints depend on your IDE's Aspire launcher support.

### Configuration

| Where | What lives there |
|---|---|
<!-- @feature auth -->
| WebApi `appsettings.Development.json` | Log levels, rate limits, access token lifetime, CORS, seed users |
<!-- @end -->
<!-- @feature !auth -->
| WebApi `appsettings.Development.json` | Log levels, rate limits, CORS |
<!-- @end -->
<!-- @feature auth -->
<!-- @feature file-storage -->
<!-- @feature email -->
| Env vars injected by Aspire | Connection string, JWT key, file storage and SMTP settings (nothing to set by hand) |
<!-- @end -->
<!-- @feature !email -->
| Env vars injected by Aspire | Connection string, JWT key and file storage settings (nothing to set by hand) |
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature email -->
| Env vars injected by Aspire | Connection string, JWT key and SMTP settings (nothing to set by hand) |
<!-- @end -->
<!-- @feature !email -->
| Env vars injected by Aspire | Connection string and JWT key (nothing to set by hand) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
<!-- @feature file-storage -->
<!-- @feature email -->
| Env vars injected by Aspire | Connection string, file storage and SMTP settings (nothing to set by hand) |
<!-- @end -->
<!-- @feature !email -->
| Env vars injected by Aspire | Connection string and file storage settings (nothing to set by hand) |
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature email -->
| Env vars injected by Aspire | Connection string and SMTP settings (nothing to set by hand) |
<!-- @end -->
<!-- @feature !email -->
| Env vars injected by Aspire | Connection string (nothing to set by hand) |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature file-storage -->
<!-- @feature auth -->
| AppHost `appsettings.json` | Parameters: PostgreSQL password, storage credentials, JWT secret |
<!-- @end -->
<!-- @feature !auth -->
| AppHost `appsettings.json` | Parameters: PostgreSQL password, storage credentials |
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature auth -->
| AppHost `appsettings.json` | Parameters: PostgreSQL password, JWT secret |
<!-- @end -->
<!-- @feature !auth -->
| AppHost `appsettings.json` | Parameters: PostgreSQL password |
<!-- @end -->
<!-- @end -->
<!-- @feature oauth -->
| Database (admin UI) | OAuth providers and their credentials |
<!-- @end -->

## Database Migrations

Restore the local tools once (this installs `dotnet-ef`), then add a migration. From the repository root:

```bash
dotnet tool restore
dotnet ef migrations add <Name> \
  --project src/backend/MyProject.Infrastructure \
  --startup-project src/backend/MyProject.WebApi \
  --output-dir Persistence/Migrations
```

Migrations apply automatically when the API starts in Development. For other environments, apply them yourself before deploying ([First Deploy](before-you-ship.md#first-deploy)).

<!-- @feature frontend -->
## Frontend API Types

`v1.d.ts` is generated from the API's OpenAPI spec. After you change an endpoint or DTO, start the API and run:

```bash
cd src/frontend && pnpm run api:generate
```

<!-- @feature claude-skills+auth -->
Without a running API, run the `/gen-types` skill's script from the repository root instead; it exports the spec through the API test host and produces the same file:

```bash
bash .claude/skills/gen-types/scripts/generate.sh
```

<!-- @end -->
Never hand-edit `v1.d.ts`. If the command fails, see [`api:generate` fails](troubleshooting.md#pnpm-run-apigenerate-fails-fetch-failed--econnrefused).

## Adding a Locale

<!-- @feature admin -->
The frontend uses [Paraglide JS](https://inlang.com/m/gerre34r/library-inlang-paraglideJs) with per-feature message files (`core`, `auth`, `admin` and others). To add a locale:
<!-- @end -->
<!-- @feature !admin -->
The frontend uses [Paraglide JS](https://inlang.com/m/gerre34r/library-inlang-paraglideJs) with per-feature message files (`core`, `dashboard` and others). To add a locale:
<!-- @end -->

1. Add the locale code to `locales` in `src/frontend/project.inlang/settings.json`.
2. Add its label and flag to `LANGUAGE_METADATA` in `src/frontend/src/lib/config/i18n.ts`.
3. Create `src/frontend/src/messages/{locale}/` with every feature file, and translate them.

When you add i18n keys later, add them in every locale.

<!-- @end -->
## Verify Before a PR

<!-- @feature claude -->
Run these from the repository root (same as the Verification section in [CLAUDE.md](../CLAUDE.md)):
<!-- @end -->
<!-- @feature !claude -->
Run these from the repository root:
<!-- @end -->

```bash
# Backend (run when src/backend/ changed)
dotnet build src/backend/MyProject.slnx -c Release && dotnet test src/backend/MyProject.slnx -c Release --no-build
<!-- @feature frontend -->

<!-- @feature audit -->
<!-- @feature auth -->
# Frontend (run when src/frontend/, AuditActions.cs or AppPermissions.cs changed)
<!-- @end -->
<!-- @feature !auth -->
# Frontend (run when src/frontend/ or AuditActions.cs changed)
<!-- @end -->
<!-- @end -->
<!-- @feature !audit -->
<!-- @feature auth -->
# Frontend (run when src/frontend/ or AppPermissions.cs changed)
<!-- @end -->
<!-- @feature !auth -->
# Frontend (run when src/frontend/ changed)
<!-- @end -->
<!-- @end -->
cd src/frontend && pnpm run test && pnpm run format && pnpm run lint && pnpm run check
<!-- @end -->
```

---

Back to the [README](../README.md) / [docs index](../README.md#documentation).
