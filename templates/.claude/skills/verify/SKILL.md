---
<!-- @feature frontend -->
description: Run the project's verification - the backend and/or frontend commands from CLAUDE.md for the stacks that changed - and report pass/fail with counts per step. Use before committing, before opening a PR, or when asked to verify, test or check the build.
<!-- @end -->
<!-- @feature !frontend -->
description: Run the project's verification - the backend commands from CLAUDE.md - and report pass/fail with counts per step. Use before committing, before opening a PR, or when asked to verify, test or check the build.
<!-- @end -->
---

Run the commands in the CLAUDE.md "Verification" section. They are the only copy; do not substitute your own.

<!-- @feature frontend -->
<!-- @feature audit -->
<!-- @feature auth -->
- Pick the stacks from the changed files (`git status`, `git diff --stat` against the base). The frontend commands also run when `AuditActions.cs` or `AppPermissions.cs` changed. If unsure, run both.
<!-- @end -->
<!-- @feature !auth -->
- Pick the stacks from the changed files (`git status`, `git diff --stat` against the base). The frontend commands also run when `AuditActions.cs` changed. If unsure, run both.
<!-- @end -->
<!-- @end -->
<!-- @feature !audit -->
<!-- @feature auth -->
- Pick the stacks from the changed files (`git status`, `git diff --stat` against the base). The frontend commands also run when `AppPermissions.cs` changed. If unsure, run both.
<!-- @end -->
<!-- @feature !auth -->
- Pick the stacks from the changed files (`git status`, `git diff --stat` against the base). If unsure, run both.
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !frontend -->
- Run the backend commands whenever `src/backend/` changed (`git status`, `git diff --stat` against the base).
<!-- @end -->
- Run each step in order and stop at the first failure, showing its errors.
<!-- @feature frontend -->
- Report counts per step: tests passed, failed and skipped per test project, frontend tests, lint and format result, svelte-check errors and warnings. Compare warnings with the base branch and say "same as before" instead of treating existing warnings as new.
<!-- @end -->
<!-- @feature !frontend -->
- Report counts per step: tests passed, failed and skipped per test project. Compare warnings with the base branch and say "same as before" instead of treating existing warnings as new.
<!-- @end -->
<!-- @feature frontend -->

UI-visible changes also need a real-browser check. In the template repo (`.claude/skills/init-verify/` exists), use `/init-verify`. In a generated project, follow the "Browser verification" step of `/polish-ui`.
<!-- @end -->
