# MyProject

<!-- Describe MyProject in one or two sentences. -->

<!-- @feature frontend -->
A .NET 10 API (Clean Architecture) with a SvelteKit (Svelte 5) frontend, created from the NETrock template.
<!-- @end -->
<!-- @feature !frontend -->
A .NET 10 API (Clean Architecture), created from the NETrock template.
<!-- @end -->

## Quick Start

### Prerequisites

- Docker, running
- .NET 10 SDK (the exact version is pinned in `global.json`)
<!-- @feature frontend -->
- Node.js 24 or later, with pnpm enabled through `corepack enable`
<!-- @end -->
- Git

### Run

```bash
dotnet run --project src/backend/MyProject.AppHost
```

<!-- @feature file-storage -->
<!-- @feature email -->
<!-- @feature frontend -->
Aspire starts PostgreSQL, RustFS and MailPit as containers, then the API and the frontend dev server. The dashboard sign-in link appears in the console.
<!-- @end -->
<!-- @feature !frontend -->
Aspire starts PostgreSQL, RustFS and MailPit as containers, then the API. The dashboard sign-in link appears in the console.
<!-- @end -->
<!-- @end -->
<!-- @feature !email -->
<!-- @feature frontend -->
Aspire starts PostgreSQL and RustFS as containers, then the API and the frontend dev server. The dashboard sign-in link appears in the console.
<!-- @end -->
<!-- @feature !frontend -->
Aspire starts PostgreSQL and RustFS as containers, then the API. The dashboard sign-in link appears in the console.
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature email -->
<!-- @feature frontend -->
Aspire starts PostgreSQL and MailPit as containers, then the API and the frontend dev server. The dashboard sign-in link appears in the console.
<!-- @end -->
<!-- @feature !frontend -->
Aspire starts PostgreSQL and MailPit as containers, then the API. The dashboard sign-in link appears in the console.
<!-- @end -->
<!-- @end -->
<!-- @feature !email -->
<!-- @feature frontend -->
Aspire starts PostgreSQL as a container, then the API and the frontend dev server. The dashboard sign-in link appears in the console.
<!-- @end -->
<!-- @feature !frontend -->
Aspire starts PostgreSQL as a container, then the API. The dashboard sign-in link appears in the console.
<!-- @end -->
<!-- @end -->
<!-- @end -->

| Service | URL |
|---|---|
<!-- @feature frontend -->
| Frontend | http://localhost:{INIT_FRONTEND_PORT} |
<!-- @end -->
| API reference (Scalar) | http://localhost:{INIT_API_PORT}/scalar |
| Aspire dashboard | https://localhost:{INIT_DASHBOARD_PORT} |

<!-- @feature file-storage -->
<!-- @feature email -->
pgAdmin, RustFS and MailPit use the ports right after the API port and are linked from the dashboard. The full port table is in [docs/development.md](docs/development.md#services-and-ports).
<!-- @end -->
<!-- @feature !email -->
pgAdmin and RustFS use the ports right after the API port and are linked from the dashboard. The full port table is in [docs/development.md](docs/development.md#services-and-ports).
<!-- @end -->
<!-- @end -->
<!-- @feature !file-storage -->
<!-- @feature email -->
pgAdmin and MailPit use the ports right after the API port and are linked from the dashboard. The full port table is in [docs/development.md](docs/development.md#services-and-ports).
<!-- @end -->
<!-- @feature !email -->
pgAdmin uses the port right after the API port and is linked from the dashboard. The full port table is in [docs/development.md](docs/development.md#services-and-ports).
<!-- @end -->
<!-- @end -->
<!-- @feature auth -->

### Development login

A superuser is seeded for local development from `src/backend/MyProject.WebApi/appsettings.Development.json` (`Seed:Users`). It exists only for local development: never reuse these credentials anywhere else. See [docs/before-you-ship.md](docs/before-you-ship.md).
<!-- @end -->

## Documentation

| Document | Covers |
|---|---|
| [docs/development.md](docs/development.md) | Daily workflow, debugging, tests |
| [docs/architecture.md](docs/architecture.md) | Layers, dependencies, request flow |
<!-- @feature frontend -->
| [docs/features.md](docs/features.md) | What the backend and frontend provide |
<!-- @end -->
<!-- @feature !frontend -->
| [docs/features.md](docs/features.md) | What the backend provides |
<!-- @end -->
<!-- @feature auth -->
| [docs/security.md](docs/security.md) | Authentication, authorization, PII handling |
<!-- @end -->
<!-- @feature !auth -->
| [docs/security.md](docs/security.md) | Security headers, CORS, rate limits, input validation |
<!-- @end -->
| [docs/before-you-ship.md](docs/before-you-ship.md) | Checklist before any deployment |
| [docs/troubleshooting.md](docs/troubleshooting.md) | Common problems and fixes |
<!-- @feature claude -->
| [CLAUDE.md](CLAUDE.md) | Conventions (also used by Claude Code) |
| [FILEMAP.md](FILEMAP.md) | Which files to update together |
<!-- @end -->

## License

See [LICENSE](LICENSE).
