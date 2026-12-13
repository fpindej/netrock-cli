---
<!-- @feature admin -->
description: Throttle an endpoint or protect it from abuse with a new rate limit policy (429) - RateLimitPolicies.cs, RateLimitingOptions.cs, RateLimiterExtensions.cs and the appsettings files. State-changing admin<!-- @feature jobs --> and job<!-- @end --> endpoints reuse AdminMutations instead.
<!-- @end -->
<!-- @feature !admin -->
description: Throttle an endpoint or protect it from abuse with a new rate limit policy (429) - RateLimitPolicies.cs, RateLimitingOptions.cs, RateLimiterExtensions.cs and the appsettings files.
<!-- @end -->
user-invocable: true
---

<!-- @feature admin -->
State-changing admin<!-- @feature jobs --> and job<!-- @end --> endpoints reuse `RateLimitPolicies.AdminMutations`; add a new policy only for a different audience or budget.

<!-- @end -->
<!-- @feature admin -->
Copy the `AdminMutations` policy end to end:
<!-- @end -->
<!-- @feature !admin -->
Copy an existing policy end to end:
<!-- @end -->

- `src/backend/MyProject.WebApi/Shared/RateLimitPolicies.cs`: the constant (kebab-case name).
- `src/backend/MyProject.WebApi/Options/RateLimitingOptions.cs`: a nested `{Name}LimitOptions : FixedWindowPolicyOptions` with ctor defaults, plus a `[Required] [ValidateObjectMembers]` property.
- `src/backend/MyProject.WebApi/Extensions/RateLimiterExtensions.cs`: register with `AddIpPolicy` (anonymous endpoints, partitioned by IP) or `AddUserPolicy` (authenticated, partitioned by user).
<!-- @feature jobs -->
<!-- @feature auth -->
- The endpoint, as in `src/backend/MyProject.WebApi/Features/Admin/JobsController.cs`: `[EnableRateLimiting(RateLimitPolicies.X)]`, `[ProducesResponseType(StatusCodes.Status429TooManyRequests)]` without `typeof`, and a `/// <response code="429">` doc line.
<!-- @end -->
<!-- @feature !auth -->
- The endpoint: `[EnableRateLimiting(RateLimitPolicies.X)]`, `[ProducesResponseType(StatusCodes.Status429TooManyRequests)]` without `typeof`, and a `/// <response code="429">` doc line.
<!-- @end -->
<!-- @end -->
<!-- @feature !jobs -->
- The endpoint: `[EnableRateLimiting(RateLimitPolicies.X)]`, `[ProducesResponseType(StatusCodes.Status429TooManyRequests)]` without `typeof`, and a `/// <response code="429">` doc line.
<!-- @end -->

## Traps

- Add the section to `appsettings.json`, `appsettings.Development.json` and `appsettings.Testing.json`. The Testing file sets every policy to `PermitLimit` 10000.<!-- @feature auth --> Without it, API tests fall back to the strict ctor defaults and start returning 429.<!-- @end -->
- `PermitLimit` must be 1-10000<!-- @feature auth --> (`MyProject.Api.Tests/Validation/RateLimitingOptionsValidationTests.cs`)<!-- @end -->.
- Update the policy list in the Rate Limiting row of `docs/features.md`.
