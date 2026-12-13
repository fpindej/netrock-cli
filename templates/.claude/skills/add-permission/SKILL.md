<!-- @feature auth -->
---
description: Add or move a permission - a new constant in AppPermissions.cs, a permission-gated endpoint<!-- @feature admin+frontend -->, a permission-gated admin page<!-- @end -->, or moving a permission between tenant and platform scope. Covers the backend constant, scope pin tests<!-- @feature !frontend --> and default grants<!-- @end --><!-- @feature frontend -->, default grants and the frontend mirror<!-- @end -->.
user-invocable: true
---

<!-- @feature jobs -->
<!-- @feature frontend -->
Copy the closest existing class: `AppPermissions.Roles` (Tenant) or `AppPermissions.Jobs` (Platform) in `src/backend/MyProject.Application/Identity/Constants/AppPermissions.cs`, with its mirror in `src/frontend/src/lib/utils/permissions.ts`.
<!-- @end -->
<!-- @feature !frontend -->
Copy the closest existing class: `AppPermissions.Roles` (Tenant) or `AppPermissions.Jobs` (Platform) in `src/backend/MyProject.Application/Identity/Constants/AppPermissions.cs`.
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature oauth -->
<!-- @feature frontend -->
Copy the closest existing class: `AppPermissions.Roles` (Tenant) or `AppPermissions.OAuthProviders` (Platform) in `src/backend/MyProject.Application/Identity/Constants/AppPermissions.cs`, with its mirror in `src/frontend/src/lib/utils/permissions.ts`.
<!-- @end -->
<!-- @feature !frontend -->
Copy the closest existing class: `AppPermissions.Roles` (Tenant) or `AppPermissions.OAuthProviders` (Platform) in `src/backend/MyProject.Application/Identity/Constants/AppPermissions.cs`.
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth -->
<!-- @feature frontend -->
Copy the closest existing class: `AppPermissions.Roles` (Tenant) in `src/backend/MyProject.Application/Identity/Constants/AppPermissions.cs`, with its mirror in `src/frontend/src/lib/utils/permissions.ts`.
<!-- @end -->
<!-- @feature !frontend -->
Copy the closest existing class: `AppPermissions.Roles` (Tenant) in `src/backend/MyProject.Application/Identity/Constants/AppPermissions.cs`.
<!-- @end -->
<!-- @end -->
<!-- @end -->

## Backend

- Permissions live in a nested class that carries `[PermissionScope(RoleScope.X)]`. There is no default scope: discovery throws at startup when the attribute is missing. `AppPermissions.All` is found by reflection, so there is no registry to update.
<!-- @feature jobs -->
<!-- @feature oauth -->
- Use `Tenant` unless the permission controls the platform itself (like `Jobs` or `OAuthProviders`). A `Platform` permission is effective only on platform-scope roles.
<!-- @end -->
<!-- @feature !oauth -->
- Use `Tenant` unless the permission controls the platform itself (like `Jobs`). A `Platform` permission is effective only on platform-scope roles.
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
<!-- @feature oauth -->
- Use `Tenant` unless the permission controls the platform itself (like `OAuthProviders`). A `Platform` permission is effective only on platform-scope roles.
<!-- @end -->
<!-- @feature !oauth -->
- Use `Tenant` unless the permission controls the platform itself. A `Platform` permission is effective only on platform-scope roles.
<!-- @end -->
<!-- @end -->
- Pin the scope in `src/backend/tests/MyProject.Unit.Tests/Application/AppPermissionsTests.cs`:
  - a new class gets an `InlineData` row in `PermissionClass_ShouldDeclareExpectedScope`;
  - every new platform permission is added to `Platform_ShouldContainExactlyThePlatformScopePermissions`.
- Gate actions with `[RequirePermission(AppPermissions.X.Y)]` on each action. Never use a class-level `[Authorize(Roles = ...)]`.
- Default grants are optional, through `DefaultPermissions` in `AppRoles.Definitions` (`AppRoles.cs`). The seeder adds missing defaults and never removes runtime grants.
- A platform permission listed as a default of a tenant role fails startup validation. The seeder also revokes platform permissions stored on tenant roles, so moving a permission to platform scope takes it away from every tenant role at the next startup.
<!-- @feature frontend -->

## Frontend

- Add the constant to `permissions.ts`. `hasPermission` is exact-match: it relies on `/users/me` expanding the wildcard, so `*` is never exposed to the client.
<!-- @feature admin -->
- The role editor (`$lib/components/admin/RolePermissionEditor.svelte`) shows raw permission strings; there are no per-permission i18n labels yet. If the task asks for labels, add them for every permission in every locale and use them wherever permissions are shown, not just for the new one.
- For a gated admin page, follow /new-page (`.claude/skills/new-page/SKILL.md`). The coupling that belongs to this skill: the page's `adminRoutes` `scope` must equal the permission class's `[PermissionScope]`. `routes.test.ts` parses `AppPermissions.cs` and fails on a mismatch, so a scope change moves the page to the other section too. The page also needs `ContentHeader.svelte` breadcrumb entries, which are not type-checked.
<!-- @end -->
<!-- @end -->

## Couplings outside src/

<!-- @feature frontend -->
<!-- @feature admin -->
- The `frontend` paths filter in `.github/workflows/ci.yml` matches `AppPermissions.cs`, so a backend-only permission change still runs `routes.test.ts`. Run the frontend checks too (see CLAUDE.md Verification). If the file ever moves, update the path there and in `docs/multitenancy.md` (Tests).
<!-- @end -->
<!-- @end -->
<!-- @feature admin -->
- A new or moved platform-scope class changes the platform lists in `docs/security.md`, `docs/multitenancy.md`, `docs/troubleshooting.md`, `docs/architecture.md`, `docs/features.md` and `docs/before-you-ship.md` (FILEMAP.md, `AppPermissions.cs` row).
<!-- @end -->
<!-- @feature !admin -->
- A new or moved platform-scope class changes the platform lists in `docs/security.md`, `docs/troubleshooting.md`, `docs/architecture.md`, `docs/features.md` and `docs/before-you-ship.md` (FILEMAP.md, `AppPermissions.cs` row).
<!-- @end -->
<!-- @end -->
