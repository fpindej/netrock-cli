---
description: Add or change an API operation - a new controller action, request/response DTO, validator, mapper or service method behind an endpoint under src/backend/MyProject.WebApi/Features/. Covers <!-- @feature admin+frontend -->the layer chain, test fixtures, audit, rate limit and type regeneration couplings<!-- @end --><!-- @feature admin+!frontend -->the layer chain, test fixtures, audit and rate limit couplings<!-- @end --><!-- @feature !admin -->the layer chain and its couplings<!-- @end --><!-- @feature !admin+auth --> (test fixtures<!-- @end --><!-- @feature !admin+auth+audit -->, audit<!-- @end --><!-- @feature !admin+!auth+audit --> (audit<!-- @end --><!-- @feature !admin+auth+frontend -->, type regeneration<!-- @end --><!-- @feature !admin+!auth+audit+frontend -->, type regeneration<!-- @end --><!-- @feature !admin+!auth+!audit+frontend --> (type regeneration<!-- @end --><!-- @feature !admin+auth -->)<!-- @end --><!-- @feature !admin+!auth+audit -->)<!-- @end --><!-- @feature !admin+!auth+!audit+frontend -->)<!-- @end -->.
user-invocable: true
---

<!-- @feature admin -->
Copy CreateRole end to end:

| Layer | File |
|---|---|
| Application interface + input | `src/backend/MyProject.Application/Features/Admin/IRoleManagementService.cs`, `Dtos/CreateRoleInput.cs` |
| Infrastructure service (`internal`) | `src/backend/MyProject.Infrastructure/Features/Admin/Services/RoleManagementService.cs` |
| WebApi request + validator | `src/backend/MyProject.WebApi/Features/Admin/Dtos/CreateRole/CreateRoleRequest.cs`, `CreateRoleRequestValidator.cs` |
| Mapper | `src/backend/MyProject.WebApi/Features/Admin/AdminMapper.cs` (`ToInput`) |
| Action | `AdminController.CreateRole` in `src/backend/MyProject.WebApi/Features/Admin/AdminController.cs` |
| Tests | `CreateRole_*` in `src/backend/tests/MyProject.Api.Tests/Controllers/AdminControllerTests.cs`, `src/backend/tests/MyProject.Component.Tests/Services/RoleManagementServiceTests.cs`; validator tests go in `src/backend/tests/MyProject.Api.Tests/Validators/` (copy `LoginRequestValidatorTests.cs`) |

CreateRole returns an anonymous `new { id = ... }` body. Do not copy that: return a typed response like `Created(string.Empty, response)` in `AuthController.cs`.
<!-- @end -->
<!-- @feature !admin -->
Follow the layer chain of an existing feature:

| Layer | File |
|---|---|
| Application interface + input | `src/backend/MyProject.Application/Features/{Feature}/I{Feature}Service.cs`, `Dtos/{Operation}Input.cs` |
| Infrastructure service (`internal`) | `src/backend/MyProject.Infrastructure/Features/{Feature}/Services/{Feature}Service.cs` |
| WebApi request + validator | `src/backend/MyProject.WebApi/Features/{Feature}/Dtos/{Operation}/{Operation}Request.cs`, `{Operation}RequestValidator.cs` |
| Mapper | `src/backend/MyProject.WebApi/Features/{Feature}/{Feature}Mapper.cs` |
| Action | `src/backend/MyProject.WebApi/Features/{Feature}/{Feature}Controller.cs` |
<!-- @feature auth -->
| Tests | `src/backend/tests/MyProject.Api.Tests/Controllers/{Controller}Tests.cs`, `src/backend/tests/MyProject.Component.Tests/Services/{Service}Tests.cs`; validator tests go in `src/backend/tests/MyProject.Api.Tests/Validators/` |
<!-- @end -->
<!-- @feature !auth -->
| Tests | Pure logic in `src/backend/tests/MyProject.Unit.Tests/`; no component or API test project ships yet |
<!-- @end -->

Return a typed response: `Ok(response)` or `Created(string.Empty, response)`.
<!-- @end -->

## Couplings

<!-- @feature auth -->
- Product endpoints extend `ApiController` (`[Authorize]`, `api/v1/...`). `api/auth/*` and `api/users` stay unversioned on purpose; do not move them.
<!-- @end -->
<!-- @feature !auth -->
- Product endpoints extend `ApiController` (`[Authorize]`, `api/v1/...`).
<!-- @end -->
<!-- @feature admin -->
- A new feature gets a C# 14 `extension(IServiceCollection)` DI extension (copy `AddAdminServices` in `Infrastructure/Features/Admin/Extensions/ServiceCollectionExtensions.cs`), called from `src/backend/MyProject.WebApi/Program.cs` next to the other `Add*Services` calls.
<!-- @end -->
<!-- @feature !admin -->
- A new feature gets a C# 14 `extension(IServiceCollection)` DI extension (copy an existing `Add*Services` in `Infrastructure/Features/*/Extensions/ServiceCollectionExtensions.cs`), called from `src/backend/MyProject.WebApi/Program.cs` next to the other `Add*Services` calls.
<!-- @end -->
- Validators sit next to the request DTO and are discovered from the WebApi assembly.
<!-- @feature jobs -->
<!-- @feature auth -->
- A string path parameter that needs format validation gets an `IRouteConstraint` in `src/backend/MyProject.WebApi/Routing/`, registered in the `options.ConstraintMap` block of `Program.cs` (example: `{jobId:jobId}` in `JobsController.cs`).
<!-- @end -->
<!-- @feature !auth -->
- A string path parameter that needs format validation gets an `IRouteConstraint` in `src/backend/MyProject.WebApi/Routing/` (create the folder if it does not exist yet), registered with `options.ConstraintMap.Add(...)` in the `AddRouting` call of `Program.cs`.
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
- A string path parameter that needs format validation gets an `IRouteConstraint` in `src/backend/MyProject.WebApi/Routing/` (create the folder if it does not exist yet), registered with `options.ConstraintMap.Add(...)` in the `AddRouting` call of `Program.cs`.
<!-- @end -->
<!-- @feature auth -->
- A new service interface used by a controller gets a Substitute property on `src/backend/tests/MyProject.Api.Tests/Fixtures/CustomWebApplicationFactory.cs`, is swapped in its service registration, and is cleared in `ResetMocks()`.
<!-- @end -->
<!-- @feature auth -->
- A new 200/201 response DTO gets a frozen record in `src/backend/tests/MyProject.Api.Tests/Contracts/ResponseContracts.cs`.
<!-- @end -->
<!-- @feature admin -->
- Mutating admin endpoints use `[EnableRateLimiting(RateLimitPolicies.AdminMutations)]` and document 429 (/add-rate-limit, `.claude/skills/add-rate-limit/SKILL.md`).
<!-- @end -->
<!-- @feature auth -->
- A permission-gated endpoint with a new permission: /add-permission (`.claude/skills/add-permission/SKILL.md`).
<!-- @end -->
<!-- @feature audit -->
<!-- @feature jobs -->
<!-- @feature frontend -->
- Audited operations add a constant to `src/backend/MyProject.Application/Features/Audit/AuditActions.cs` (platform actions also record `AuditAuthorityScopes.Platform` in metadata, as in `JobManagementService`). The frontend needs a label in `src/frontend/src/lib/utils/audit.ts` and `audit_action_*` keys in every locale's `audit.json`; `audit.test.ts` fails without them, and CI runs it on backend-only changes through the frontend paths filter.
<!-- @end -->
<!-- @feature !frontend -->
- Audited operations add a constant to `src/backend/MyProject.Application/Features/Audit/AuditActions.cs` (platform actions also record `AuditAuthorityScopes.Platform` in metadata, as in `JobManagementService`).
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature frontend -->
- Audited operations add a constant to `src/backend/MyProject.Application/Features/Audit/AuditActions.cs`. The frontend needs a label in `src/frontend/src/lib/utils/audit.ts` and `audit_action_*` keys in every locale's `audit.json`; `audit.test.ts` fails without them, and CI runs it on backend-only changes through the frontend paths filter.
<!-- @end -->
<!-- @feature !frontend -->
- Audited operations add a constant to `src/backend/MyProject.Application/Features/Audit/AuditActions.cs`.
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature frontend+auth -->
- Any request or response shape change is a public API change: check FILEMAP.md, then regenerate the frontend types with /gen-types (`.claude/skills/gen-types/SKILL.md`). Never hand-edit `v1.d.ts`.
<!-- @end -->
<!-- @feature frontend+!auth -->
- Any request or response shape change is a public API change: check FILEMAP.md, then regenerate the frontend types with `pnpm run api:generate` in `src/frontend` against a running API. Never hand-edit `v1.d.ts`.
<!-- @end -->
<!-- @feature !frontend -->
- Any request or response shape change is a public API change: check FILEMAP.md.
<!-- @end -->
