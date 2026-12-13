---
description: Add a setting, secret, environment variable or typed options class - a new appsettings section or key, an Options class with validation<!-- @feature !frontend --> or an AppHost WithEnvironment wiring<!-- @end --><!-- @feature frontend -->, an AppHost WithEnvironment wiring, or a frontend server env value in .env.example / server.ts<!-- @end -->.
user-invocable: true
---

## Backend value

- Keys are `Section:Key` in appsettings and `Section__Key` as env vars (<!-- @feature file-storage -->`FileStorage__Endpoint`, <!-- @end --><!-- @feature email -->`Email__Smtp__Host`<!-- @end --><!-- @feature !email -->`ConnectionStrings__Database`<!-- @end -->).
<!-- @feature auth -->
- Aspire injects infrastructure connection strings and credentials. Copy the `Authentication__Jwt__Key` wiring in `src/backend/MyProject.AppHost/Program.cs` (an `AddParameter` with a dev default under `Parameters` in the AppHost `appsettings.json`, then `.WithEnvironment(...)` on the api resource).
<!-- @end -->
<!-- @feature !auth -->
- Aspire injects infrastructure connection strings and credentials: an `AddParameter` with a dev default under `Parameters` in the AppHost `appsettings.json` (like `postgres-password` in `src/backend/MyProject.AppHost/Program.cs`), then `.WithEnvironment(...)` on the api resource.
<!-- @end -->
- `src/backend/MyProject.WebApi/appsettings.Development.json` holds only behavioral dev config plus standalone defaults, so the API still runs without Aspire.
<!-- @feature file-storage -->
- `appsettings.json` defines the full structure. Required secrets get `<UPPER_SNAKE>` placeholders there (for example `<FILE_STORAGE_SECRET_KEY>`).
<!-- @end -->
<!-- @feature !file-storage -->
- `appsettings.json` defines the full structure. Required secrets get `<UPPER_SNAKE>` placeholders there (for example `<DB_CONNECTION_STRING>`).
<!-- @end -->
- Must-configure production settings go in `docs/before-you-ship.md`.

## Typed options class

<!-- @feature jobs -->
Copy `src/backend/MyProject.Infrastructure/Features/Jobs/Options/JobSchedulingOptions.cs` and its registration in `AddJobScheduling` (`Features/Jobs/Extensions/ServiceCollectionExtensions.cs`). For nested sections or cross-field rules, copy `src/backend/MyProject.WebApi/Options/RateLimitingOptions.cs` (`[Required] [ValidateObjectMembers]` on nested objects, `IValidatableObject` for cross-field rules).
<!-- @end -->
<!-- @feature !jobs -->
Copy `src/backend/MyProject.WebApi/Options/HostingOptions.cs` and its registration in `AddHostingConfiguration` (`WebApi/Extensions/HostingExtensions.cs`). For nested sections or cross-field rules, copy `src/backend/MyProject.WebApi/Options/RateLimitingOptions.cs` (`[Required] [ValidateObjectMembers]` on nested objects, `IValidatableObject` for cross-field rules).
<!-- @end -->

- Location: `Infrastructure/Features/{Feature}/Options/`<!-- @feature auth --> (top-level exceptions: `Infrastructure/Caching/Options`, `Infrastructure/Persistence/Options`)<!-- @end -->, or `WebApi/Options/` for WebApi-only config.
<!-- @feature auth -->
- API tests run in the Testing environment (`CustomWebApplicationFactory` calls `UseEnvironment("Testing")`). A section with `[Required]` values and `ValidateOnStart` needs values in `appsettings.Testing.json` too, or the test host fails to start.
<!-- @end -->
<!-- @feature !auth -->
- A section with `[Required]` values and `ValidateOnStart` needs values in `appsettings.Testing.json` too, or a host started in the Testing environment fails to start.
<!-- @end -->
- `appsettings.Development.json` and `appsettings.Testing.json` are not published (`StripDevConfig` in `MyProject.WebApi.csproj`; `/p:StripDevConfig=false` keeps them). Production values come from `appsettings.json` and env vars only.
<!-- @feature auth -->
- Each options class has a validation test: `src/backend/tests/MyProject.Component.Tests/Validation/{Name}OptionsValidationTests.cs`, or `MyProject.Api.Tests/Validation/` for WebApi options.
<!-- @end -->
<!-- @feature !auth -->
- Give each options class a validation test (`{Name}OptionsValidationTests`) once the project has a component or API test project.
<!-- @end -->
<!-- @feature frontend -->

## Frontend value

<!-- @feature captcha -->
Copy the `TURNSTILE_SITE_KEY` flow: `src/frontend/src/lib/config/server.ts` (`SERVER_CONFIG`, `$env/dynamic/private`) -> `src/frontend/src/routes/(public)/+layout.server.ts` -> page data.
<!-- @end -->
<!-- @feature !captcha -->
Copy the `API_URL` flow: `src/frontend/src/lib/config/server.ts` (`SERVER_CONFIG`, `$env/dynamic/private`) -> `src/frontend/src/routes/+layout.server.ts` -> page data.
<!-- @end -->

- Server-only values go in `SERVER_CONFIG`. Never re-export `server.ts` from the `$lib/config` barrel; `index.ts` is client-safe only.
- Values the browser needs are read at runtime on the server and passed through SSR layout data, so one image works in every environment. Prefer this to build-time `PUBLIC_*` vars.
- No `$env/static/public` var exists today. Adding one would need `ARG` + `ENV` in `src/frontend/Dockerfile` before `pnpm run build`, plus a `--build-arg` in `.github/workflows/docker.yml`.
- Add every var to `src/frontend/.env.example` (documented placeholder) and `src/frontend/.env.test` (a valid value: CI copies `.env.test` to `.env` before the frontend checks).
<!-- @end -->
