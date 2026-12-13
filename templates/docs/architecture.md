# Architecture

> **Covers:** how the pieces fit: components, layers, where code goes, the request path, where authority lives, tests and folders. **Read this if:** you are about to change code and want the mental model first.

**TL;DR**
<!-- @feature frontend -->
- An API-first .NET 10 monolith, with a SvelteKit frontend that proxies `/api/*` to it (BFF).
<!-- @end -->
<!-- @feature !frontend -->
- An API-first .NET 10 monolith.
<!-- @end -->
- Clean Architecture layers. Architecture tests check the dependency direction, and a violation fails `dotnet test`.
- Every error response is ProblemDetails (RFC 9457).
<!-- @feature auth -->
- Authority is decided by one resolver and one evaluator: `IRoleAuthorityResolver` resolves roles and `PermissionEvaluator` decides permission checks.
<!-- @end -->
<!-- @feature auth -->
- 4 backend test projects, and `dotnet test` runs without Docker or PostgreSQL.
<!-- @end -->
<!-- @feature !auth -->
- 2 backend test projects, and `dotnet test` runs without Docker or PostgreSQL.
<!-- @end -->

---

## Components

| Component | What it does | Local (Aspire) | Production |
|---|---|---|---|
<!-- @feature frontend -->
| SvelteKit frontend | Serves the UI and proxies `/api/*` to the API (BFF) | Base port (13000 by default); 5173 with bare `pnpm dev` | Container on port 3000 |
<!-- @end -->
| .NET API | The public API: controllers, <!-- @feature auth -->auth, <!-- @end -->business logic | Base port + 2 (13002 by default) | Container on port 8080 |
<!-- @feature audit -->
<!-- @feature jobs -->
<!-- @feature auth -->
| PostgreSQL | EF Core data, audit trail, Hangfire job storage, Data Protection keys | Aspire container | Your database |
<!-- @end -->
<!-- @feature !auth -->
| PostgreSQL | EF Core data, audit trail, Hangfire job storage | Aspire container | Your database |
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature auth -->
| PostgreSQL | EF Core data, audit trail, Data Protection keys | Aspire container | Your database |
<!-- @end -->
<!-- @feature !auth -->
| PostgreSQL | EF Core data, audit trail | Aspire container | Your database |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !audit -->
<!-- @feature jobs -->
<!-- @feature auth -->
| PostgreSQL | EF Core data, Hangfire job storage, Data Protection keys | Aspire container | Your database |
<!-- @end -->
<!-- @feature !auth -->
| PostgreSQL | EF Core data, Hangfire job storage | Aspire container | Your database |
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature auth -->
| PostgreSQL | EF Core data, Data Protection keys | Aspire container | Your database |
<!-- @end -->
<!-- @feature !auth -->
| PostgreSQL | EF Core data | Aspire container | Your database |
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature file-storage -->
<!-- @feature avatars -->
| S3 storage | Blob storage for files such as avatars | RustFS container | S3-compatible storage |
<!-- @end -->
<!-- @feature !avatars -->
| S3 storage | Blob storage for files | RustFS container | S3-compatible storage |
<!-- @end -->
<!-- @end -->
<!-- @feature jobs -->
| Hangfire | Recurring and fire-and-forget background jobs | Inside the API process | Inside the API container |
<!-- @end -->
<!-- @feature email -->
<!-- @feature jobs -->
| SMTP (MailKit) | Transactional email from Fluid templates, queued through Hangfire with retries when job scheduling is on (default) | MailPit | Your SMTP server |
<!-- @end -->
<!-- @feature !jobs -->
| SMTP (MailKit) | Transactional email from Fluid templates | MailPit | Your SMTP server |
<!-- @end -->
<!-- @end -->
| OpenTelemetry | Traces, logs and metrics | Aspire Dashboard | Your OTLP endpoint |

<!-- @feature oauth -->
The system overview diagram is in the [README](../README.md), the OAuth providers in [Features](features.md#backend), and the full port map in [Development](development.md#services-and-ports).
<!-- @end -->
<!-- @feature !oauth -->
The system overview diagram is in the [README](../README.md), and the full port map in [Development](development.md#services-and-ports).
<!-- @end -->

---

## Layers

Backend project references. Arrows point from the project that references to the project it depends on; AppHost only starts WebApi.

```mermaid
flowchart TB
    AppHost["AppHost (Aspire)"]
    WebApi
    ServiceDefaults
    Infrastructure
    Application
    Domain
    Shared

    AppHost -. "starts (AddDotnetProject, no reference)" .-> WebApi
    WebApi -- references --> Infrastructure
    WebApi -- references --> ServiceDefaults
    Infrastructure -- references --> Application
    Infrastructure -- references --> Domain
    Application -- references --> Domain
    Application -- references --> Shared
```

- Architecture tests enforce this direction: Shared depends on no other project, Domain not on Application, Infrastructure or WebApi, Application not on Infrastructure or WebApi, and Infrastructure never on WebApi. A violation fails `dotnet test`, not `dotnet build`.
- A typical feature touches Domain, Application, Infrastructure and WebApi. See [Where Code Goes](#where-code-goes).

---

## Where Code Goes

| Kind of code | Layer | Path |
|---|---|---|
| Entities (`BaseEntity` adds audit and soft-delete fields to entities you add) | Domain | `src/backend/MyProject.Domain/` |
<!-- @feature auth -->
| Service interfaces, DTOs, permissions | Application | `src/backend/MyProject.Application/` |
<!-- @end -->
<!-- @feature !auth -->
| Service interfaces, DTOs | Application | `src/backend/MyProject.Application/` |
<!-- @end -->
<!-- @feature auth -->
<!-- @feature jobs -->
<!-- @feature file-storage -->
<!-- @feature oauth -->
| Service implementations (`internal`), EF Core, Identity, caching, jobs, storage, email, OAuth | Infrastructure | `src/backend/MyProject.Infrastructure/` |
<!-- @end -->
<!-- @feature !oauth -->
| Service implementations (`internal`), EF Core and the services of each enabled feature | Infrastructure | `src/backend/MyProject.Infrastructure/` |
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
| Service implementations (`internal`), EF Core and the services of each enabled feature | Infrastructure | `src/backend/MyProject.Infrastructure/` |
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
| Service implementations (`internal`), EF Core and the services of each enabled feature | Infrastructure | `src/backend/MyProject.Infrastructure/` |
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
| Service implementations (`internal`), EF Core and the services of each enabled feature | Infrastructure | `src/backend/MyProject.Infrastructure/` |
<!-- @end -->
| Result pattern, error types, cross-cutting utilities | Shared | `src/backend/MyProject.Shared/` |
| Controllers, middleware, validation, authorization | WebApi | `src/backend/MyProject.WebApi/` |
<!-- @feature frontend -->
| Components, one folder per feature with a barrel `index.ts` | Frontend | `src/frontend/src/lib/components/{feature}/` |
<!-- @feature auth -->
| Authenticated pages (sidebar layout) | Frontend | `src/frontend/src/routes/(app)/` |
<!-- @end -->
<!-- @feature !auth -->
| Pages (sidebar layout) | Frontend | `src/frontend/src/routes/(app)/` |
<!-- @end -->
<!-- @feature auth -->
<!-- @feature oauth -->
| Public pages (login, register, password reset, email verification, OAuth callback) | Frontend | `src/frontend/src/routes/(public)/` |
<!-- @end -->
<!-- @feature !oauth -->
| Public pages (login, register, password reset, email verification) | Frontend | `src/frontend/src/routes/(public)/` |
<!-- @end -->
<!-- @end -->
| Translations | Frontend | `src/frontend/src/messages/{locale}/` |
<!-- @end -->

<!-- @feature claude-skills -->
For the steps, see [Adding a Feature](development.md#adding-a-feature).

<!-- @end -->
---

## Request Lifecycle

<!-- @feature frontend -->
One request from the browser to a response. Every rejection, from the proxy or the API, comes back as ProblemDetails.

```mermaid
sequenceDiagram
    participant B as Browser
    participant P as SvelteKit proxy
    participant API as API pipeline
    participant C as Controller
    participant S as Service
    B->>P: /api/* request with cookies
    alt Foreign Origin on POST, PUT, PATCH, DELETE
        P-->>B: 403 ProblemDetails
    end
    P->>API: Allowlisted headers and cookies
    alt Rate limit exceeded
        API-->>P: 429 ProblemDetails
    <!-- @feature auth -->
    else Not signed in or missing permission
        API-->>P: 401 or 403 ProblemDetails
    <!-- @end -->
    end
    API->>C: Routed request
    C->>S: Call Application interface
    Note over S: internal Infrastructure<br/>class, may use<br/>MyProjectDbContext
    S-->>C: Result or Result<T>
    alt Success
        C-->>P: 2xx with response DTO
    else Failure
        C-->>P: ProblemDetails via<br/>ProblemFactory.Create
    end
    P-->>B: Response, server headers stripped
```

- The browser only talks to the SvelteKit server. The proxy is the catch-all route in `src/frontend/src/routes/api/[...path]/`.
<!-- @feature auth -->
- In order: the proxy rejects a foreign `Origin` on POST, PUT, PATCH and DELETE (403); the API rate limits (429) and checks authentication and permissions (401 or 403); the controller turns a failed `Result` into ProblemDetails with `ProblemFactory.Create`; the proxy strips server headers from the response.
<!-- @end -->
<!-- @feature !auth -->
- In order: the proxy rejects a foreign `Origin` on POST, PUT, PATCH and DELETE (403); the API rate limits (429); the controller turns a failed `Result` into ProblemDetails with `ProblemFactory.Create`; the proxy strips server headers from the response.
<!-- @end -->
<!-- @end -->
<!-- @feature !frontend -->
One request from a client to a response. Every rejection comes back as ProblemDetails.

```mermaid
sequenceDiagram
    participant B as Client
    participant API as API pipeline
    participant C as Controller
    participant S as Service
    B->>API: /api/* request
    alt Foreign Origin on POST, PUT, PATCH, DELETE
        API-->>B: 403 ProblemDetails
    else Rate limit exceeded
        API-->>B: 429 ProblemDetails
    <!-- @feature auth -->
    else Not signed in or missing permission
        API-->>B: 401 or 403 ProblemDetails
    <!-- @end -->
    end
    API->>C: Routed request
    C->>S: Call Application interface
    Note over S: internal Infrastructure<br/>class, may use<br/>MyProjectDbContext
    S-->>C: Result or Result<T>
    alt Success
        C-->>B: 2xx with response DTO
    else Failure
        C-->>B: ProblemDetails via<br/>ProblemFactory.Create
    end
```

<!-- @feature auth -->
- In order: `OriginValidationMiddleware` rejects a foreign `Origin` on POST, PUT, PATCH and DELETE (403); the API rate limits (429) and checks authentication and permissions (401 or 403); the controller turns a failed `Result` into ProblemDetails with `ProblemFactory.Create`.
<!-- @end -->
<!-- @feature !auth -->
- In order: `OriginValidationMiddleware` rejects a foreign `Origin` on POST, PUT, PATCH and DELETE (403); the API rate limits (429); the controller turns a failed `Result` into ProblemDetails with `ProblemFactory.Create`.
<!-- @end -->
<!-- @end -->
<!-- @feature auth -->
- How each protection behaves is in [Security](security.md): [Authorization](security.md#authorization), [Rate Limits](security.md#rate-limits), and [Transport, CORS and CSRF](security.md#transport-cors-and-csrf).
<!-- @end -->
<!-- @feature !auth -->
- How each protection behaves is in [Security](security.md): [Rate Limits](security.md#rate-limits) and [Transport, CORS and CSRF](security.md#transport-cors-and-csrf).
<!-- @end -->

<!-- @feature auth -->
---

## Authority and Tenancy

The app runs as a single tenant, with seams for a tenancy layer.

| Type | Layer | Role |
|---|---|---|
| `IRoleAuthorityResolver` | Infrastructure | Turns role assignments into roles, rank and permissions. Tokens<!-- @feature admin -->, `/users/me`, hierarchy checks and role management<!-- @end --><!-- @feature !admin --> and `/users/me`<!-- @end --> read it. |
| `PermissionEvaluator` | Application | Decides every permission check. |
<!-- @feature admin -->
| `PermissionEscalationGuard`, `IPlatformOperatorGuard` | Infrastructure | Enforce the invariants. |
| `RoleManageAuthority`, `UserAssignmentAuthority`, `RolePlacementCalculator` | Infrastructure | Pure rules for role management, user role assignment and role placement. Mutations enforce them; read models report them. |
<!-- @end -->
<!-- @feature jobs -->
| `ITenantContext` | Application | Tenant scope per unit of work: `SingleTenant` for HTTP requests, `System` for recurring jobs. |
<!-- @end -->
<!-- @feature !jobs -->
| `ITenantContext` | Application | Tenant scope per unit of work: `SingleTenant` for HTTP requests. |
<!-- @end -->

<!-- @feature admin -->
Every role has `Tenant` or `Platform` scope. The seeded Superuser, the platform operator, is the only platform role; `Admin`, `User` and custom roles are tenant roles. The rules are in [Security](security.md#multitenancy-seam); the direction, roadmap and upgrade note are in [Multitenancy](multitenancy.md).
<!-- @end -->
<!-- @feature !admin -->
Every role has `Tenant` or `Platform` scope. The seeded Superuser, the platform operator, is the only platform role; `Admin` and `User` are tenant roles. The rules are in [Security](security.md#multitenancy-seam).
<!-- @end -->

<!-- @end -->
---

## Testing

| Project | Covers |
|---|---|
<!-- @feature auth -->
| `MyProject.Unit.Tests` | Result pattern, error messages, phone normalization, base entity, roles, permissions |
<!-- @end -->
<!-- @feature !auth -->
| `MyProject.Unit.Tests` | Result pattern, error messages, phone normalization, base entity |
<!-- @end -->
<!-- @feature auth -->
<!-- @feature 2fa -->
<!-- @feature oauth -->
<!-- @feature admin -->
| `MyProject.Component.Tests` | Services with mocked dependencies: auth (login, register, refresh, token rotation, 2FA), admin (hierarchy, role assignment, lock and delete), role management, user service, OAuth external auth |
| `MyProject.Api.Tests` | The full HTTP pipeline: status codes, auth gates, ProblemDetails shape, validators, response contracts, permission enforcement, 2FA and OAuth endpoints |
<!-- @end -->
<!-- @feature !admin -->
| `MyProject.Component.Tests` | Services with mocked dependencies: auth (login, register, refresh, token rotation), user service and the services of each enabled feature |
| `MyProject.Api.Tests` | The full HTTP pipeline: status codes, auth gates, ProblemDetails shape, validators, response contracts, permission enforcement |
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth -->
| `MyProject.Component.Tests` | Services with mocked dependencies: auth (login, register, refresh, token rotation), user service and the services of each enabled feature |
| `MyProject.Api.Tests` | The full HTTP pipeline: status codes, auth gates, ProblemDetails shape, validators, response contracts, permission enforcement |
<!-- @end -->
<!-- @end -->
<!-- @feature !2fa -->
| `MyProject.Component.Tests` | Services with mocked dependencies: auth (login, register, refresh, token rotation), user service and the services of each enabled feature |
| `MyProject.Api.Tests` | The full HTTP pipeline: status codes, auth gates, ProblemDetails shape, validators, response contracts, permission enforcement |
<!-- @end -->
<!-- @end -->
| `MyProject.Architecture.Tests` | Layer direction, naming, access modifiers, the authority seams (<!-- @feature auth -->raw role-claim readers, <!-- @end -->who may enter the system tenant scope<!-- @feature auth -->, log enrichment reading only the user id<!-- @end -->), and the console-only bootstrap logger used only by `Program` |

Run them all from the repository root:

```bash
dotnet test src/backend/MyProject.slnx -c Release
```

<!-- @feature auth -->
The tests run in-process, so you need no Docker or PostgreSQL. The Component and API tests use the EF Core InMemory provider.
<!-- @end -->
<!-- @feature !auth -->
The tests run in-process, so you need no Docker or PostgreSQL.
<!-- @end -->

---

## Project Structure

<details>
<summary>Folder tree</summary>

```
src/
<!-- @feature frontend -->
|-- backend/
|   |-- MyProject.AppHost/        # Aspire orchestration for local development
|   |-- MyProject.ServiceDefaults/ # Shared service defaults (OpenTelemetry)
|   |-- MyProject.{Shared,Domain,Application,Infrastructure,WebApi}/  # See Where Code Goes
|   |-- HealthProbe/              # Health probe binary shipped in the API image
<!-- @feature auth -->
|   +-- tests/                    # Unit, Component, Api, Architecture (see Testing)
<!-- @end -->
<!-- @feature !auth -->
|   +-- tests/                    # Unit, Architecture (see Testing)
<!-- @end -->
|
+-- frontend/src/
    |-- lib/
    |   |-- api/                  # Type-safe API client + generated OpenAPI types
<!-- @feature auth -->
    |   |-- auth/                 # Auth helpers and middleware
<!-- @end -->
    |   |-- components/
<!-- @feature admin -->
<!-- @feature oauth -->
    |   |   |-- admin/            # Tables, cards, editors, OAuth management
<!-- @end -->
<!-- @feature !oauth -->
    |   |   |-- admin/            # Tables, cards, editors
<!-- @end -->
<!-- @end -->
<!-- @feature auth -->
<!-- @feature captcha -->
<!-- @feature 2fa -->
    |   |   |-- auth/             # Login, register, CAPTCHA, 2FA, password reset
<!-- @end -->
<!-- @feature !2fa -->
    |   |   |-- auth/             # Login, register, password reset
<!-- @end -->
<!-- @end -->
<!-- @feature !captcha -->
    |   |   |-- auth/             # Login, register, password reset
<!-- @end -->
<!-- @end -->
    |   |   |-- common/           # PageHeader, EmptyState, FieldError
    |   |   |-- dashboard/        # <!-- @feature auth -->Account status, quick actions, guides<!-- @end --><!-- @feature !auth -->Developer guide<!-- @end -->
    |   |   |-- layout/           # Sidebar, header, command palette, theme, language
<!-- @feature oauth -->
    |   |   |-- oauth/            # Provider buttons, connected accounts, icons
<!-- @end -->
<!-- @feature auth -->
<!-- @feature avatars -->
    |   |   |-- profile/          # Profile editing, avatar management
<!-- @end -->
<!-- @feature !avatars -->
    |   |   |-- profile/          # Profile editing
<!-- @end -->
<!-- @feature 2fa -->
    |   |   |-- settings/         # Password change, 2FA setup, account deletion
<!-- @end -->
<!-- @feature !2fa -->
    |   |   |-- settings/         # Password change, account deletion
<!-- @end -->
<!-- @end -->
    |   |   +-- ui/               # shadcn-svelte
    |   |-- config/               # i18n, routes, server
<!-- @feature auth -->
    |   |-- hooks/, schemas/, types/
<!-- @end -->
<!-- @feature !auth -->
    |   |-- hooks/
<!-- @end -->
    |   |-- state/                # Reactive state (.svelte.ts): theme, shortcuts, health, breadcrumb
    |   +-- utils/                # <!-- @feature auth -->Permissions, <!-- @end -->platform detection, <!-- @feature audit -->audit labels, <!-- @end -->class merging
    |-- routes/
<!-- @feature admin -->
<!-- @feature auth -->
    |   |-- (app)/                # admin, dashboard, profile, settings
<!-- @end -->
<!-- @feature !auth -->
    |   |-- (app)/                # admin, dashboard
<!-- @end -->
<!-- @end -->
<!-- @feature !admin -->
<!-- @feature auth -->
    |   |-- (app)/                # dashboard, profile, settings
<!-- @end -->
<!-- @feature !auth -->
    |   |-- (app)/                # dashboard
<!-- @end -->
<!-- @end -->
<!-- @feature auth -->
    |   |-- (public)/
<!-- @end -->
    |   +-- api/                  # API proxy (origin-checked)
    +-- messages/                 # en, cs
<!-- @end -->
<!-- @feature !frontend -->
+-- backend/
    |-- MyProject.AppHost/        # Aspire orchestration for local development
    |-- MyProject.ServiceDefaults/ # Shared service defaults (OpenTelemetry)
    |-- MyProject.{Shared,Domain,Application,Infrastructure,WebApi}/  # See Where Code Goes
    |-- HealthProbe/              # Health probe binary shipped in the API image
<!-- @feature auth -->
    +-- tests/                    # Unit, Component, Api, Architecture (see Testing)
<!-- @end -->
<!-- @feature !auth -->
    +-- tests/                    # Unit, Architecture (see Testing)
<!-- @end -->
<!-- @end -->
```

</details>

---

Back to the [README](../README.md) / [docs index](../README.md#documentation).
