# CLAUDE.md

<!-- @feature frontend -->
.NET 10 API (Clean Architecture) + SvelteKit frontend (Svelte 5), run locally with Aspire.
<!-- @end -->
<!-- @feature !frontend -->
.NET 10 API (Clean Architecture), run locally with Aspire.
<!-- @end -->

<!-- @feature frontend -->
The backend API is the core. It is public-facing and serves any client (web, mobile, other backends); the SvelteKit app is a full reference client, not a throwaway. Treat every API change as if unknown consumers depend on it.
<!-- @end -->
<!-- @feature !frontend -->
The backend API is the core. It is public-facing and serves any client (web, mobile, other backends). Treat every API change as if unknown consumers depend on it.
<!-- @end -->

```
<!-- @feature frontend -->
<!-- @feature file-storage -->
Frontend (SvelteKit, base port, default 13000) -> /api/* proxy -> API (.NET, base+2) -> PostgreSQL / S3 (RustFS locally)
<!-- @end -->
<!-- @feature !file-storage -->
Frontend (SvelteKit, base port, default 13000) -> /api/* proxy -> API (.NET, base+2) -> PostgreSQL
<!-- @end -->
<!-- @end -->
<!-- @feature !frontend -->
<!-- @feature file-storage -->
API (.NET, base+2) -> PostgreSQL / S3 (RustFS locally)
<!-- @end -->
<!-- @feature !file-storage -->
API (.NET, base+2) -> PostgreSQL
<!-- @end -->
<!-- @end -->
Backend layers: WebApi -> Application <- Infrastructure -> Domain + Shared
```

## Hard Rules

### Backend

- `Result`/`Result<T>` for all fallible operations - never throw for business logic
- `TimeProvider` (injected) - never `DateTime.UtcNow` or `DateTimeOffset.UtcNow`
- C# 14 `extension(T)` blocks for new extension methods
- Never `null!` - fix the design instead
- `ProblemDetails` (RFC 9457) for all error responses - never anonymous objects or raw strings
- `internal` on all Infrastructure service implementations
- `/// <summary>` XML docs on all public and internal API surface
<!-- @feature jobs -->
- `System.Text.Json` only - never `Newtonsoft.Json`. Its pin in `Directory.Packages.props` (referenced by Infrastructure) only patches Hangfire's transitive CVE-2024-21907; keep it
<!-- @end -->
<!-- @feature !jobs -->
- `System.Text.Json` only - never `Newtonsoft.Json`
<!-- @end -->
- NuGet versions in `src/backend/Directory.Packages.props` only - never in `.csproj`
<!-- @feature auth -->
- `api/auth/*` and `api/users` are deliberately unversioned (not under `/api/v1`); never propose versioning them
<!-- @end -->
- LTS .NET only: no STS target frameworks; framework-aligned package majors wait for the next LTS TFM move
- The template ships no EF migrations; a schema change goes under Heads-up in the PR and in the release Upgrade notes

<!-- @feature frontend -->
### Frontend

- Never hand-edit `v1.d.ts` - regenerate it
- Svelte 5 Runes only - never `export let`
- `interface Props` + `$props()` - never `$props<{...}>()`
- Logical CSS only: `ms-*`/`me-*`/`ps-*`/`pe-*` - never `ml-*`/`mr-*`/`pl-*`/`pr-*`
- No `any` - define proper interfaces
- Feature folders in `$lib/components/{feature}/` with barrel `index.ts`
- shadcn-svelte components (`pnpm dlx shadcn-svelte@latest add <name>`) - never build what shadcn already provides
- Pixel-perfect responsiveness: mobile, tablet, desktop, ultrawide, landscape and portrait
- Touch targets minimum 44px on all interactive elements
- Unified UX: reuse existing components and patterns so the app feels like one product
- No overflow: dialogs, modals and pages never show scrollbars; fit content to the viewport

<!-- @end -->
### Cross-Cutting

<!-- @feature auth -->
- Security first: when convenience and security conflict, choose security. Deny by default, open selectively. Full PII compliance (`users.view_pii` permission, server-side masking, no PII in logs, URLs or errors)
<!-- @end -->
<!-- @feature !auth -->
- Security first: when convenience and security conflict, choose security. Deny by default, open selectively. Full PII compliance (no PII in logs, URLs or errors)
<!-- @end -->
- Work on a feature branch; never commit to the default branch (master here)
- Atomic commits: `type(scope): imperative description` (Conventional Commits). No `Co-Authored-By` lines (`.claude/settings.json` attribution also suppresses them)
- No dead code: remove unused imports, variables, functions, files and stale references in the same commit
- No em dashes anywhere (code, comments, docs, UI). Use `-` or rewrite the sentence

## Working model

- Delegate to subagents for parallel work or independent review; do small, contained edits directly. Implementer: `engineer`.
<!-- @feature auth -->
<!-- @feature frontend -->
- After non-trivial changes, run reviewers in parallel: backend -> `backend-reviewer` + `security-reviewer`; frontend -> `frontend-reviewer` + `ux-designer`; infra -> `devops-reviewer` + `security-reviewer`. Auth, permissions, PII or tokens always add `security-reviewer`.
<!-- @end -->
<!-- @feature !frontend -->
- After non-trivial changes, run reviewers in parallel: backend -> `backend-reviewer` + `security-reviewer`; infra -> `devops-reviewer` + `security-reviewer`. Auth, permissions, PII or tokens always add `security-reviewer`.
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
<!-- @feature frontend -->
- After non-trivial changes, run reviewers in parallel: backend -> `backend-reviewer`; frontend -> `frontend-reviewer` + `ux-designer`; infra -> `devops-reviewer`.
<!-- @end -->
<!-- @feature !frontend -->
- After non-trivial changes, run reviewers in parallel: backend -> `backend-reviewer`; infra -> `devops-reviewer`.
<!-- @end -->
<!-- @end -->
- Subagents never commit. The main session commits each logical unit as soon as it is green, without asking.
<!-- @feature auth -->
- Features ship with tests (component, API integration, validator as applicable).
<!-- @end -->
<!-- @feature !auth -->
- Features ship with tests (unit tests as applicable; no component or API integration test project ships yet).
<!-- @end -->
<!-- @feature frontend -->
<!-- @feature claude-skills+auth -->
- Backend API change (endpoint, DTO, response shape): regenerate `src/frontend/src/lib/api/v1.d.ts` with `/gen-types` (`.claude/skills/gen-types/SKILL.md`).
<!-- @end -->
<!-- @feature !claude-skills -->
- Backend API change (endpoint, DTO, response shape): regenerate `src/frontend/src/lib/api/v1.d.ts` (`pnpm run api:generate` in `src/frontend` against a running API).
<!-- @end -->
<!-- @feature claude-skills+!auth -->
- Backend API change (endpoint, DTO, response shape): regenerate `src/frontend/src/lib/api/v1.d.ts` (`pnpm run api:generate` in `src/frontend` against a running API).
<!-- @end -->
<!-- @end -->
- Before editing a file listed in `FILEMAP.md`, follow its row and update the consumers in the same commit.
- Working in a worktree from a session rooted elsewhere: read that worktree's `CLAUDE.md` and `.claude/rules/*.md` for the stacks you touch; they do not auto-load.
<!-- @feature claude-skills -->
- Ship a PR or a stack end to end with the `ship-pr` workflow (`.claude/workflows/ship-pr.js`); PR, stack and session-doc conventions are in `/create-pr` (`.claude/skills/create-pr/SKILL.md`).
<!-- @end -->
<!-- @feature !claude-skills -->
- Ship a PR or a stack end to end with the `ship-pr` workflow (`.claude/workflows/ship-pr.js`).
<!-- @end -->

## Breaking Changes

| Layer | Breaking change |
|---|---|
| Domain entity | Renaming/removing a property, changing a type |
| Application interface/DTO | Changing a method signature, renaming/removing a field, changing nullability |
| WebApi endpoint | Changing route, method, request/response shape, status codes, error `code` values |
<!-- @feature frontend -->
| Frontend API types | Always regenerated - broken by any backend DTO change |
| i18n keys | Renaming a key (all usages break) |
<!-- @end -->

<!-- @feature frontend -->
Before modifying: check `FILEMAP.md`, search all usages, regenerate types if the API changed, update i18n in every locale, document it in the commit body. Prefer additive changes; if breaking, update all consumers in the same PR.
<!-- @end -->
<!-- @feature !frontend -->
Before modifying: check `FILEMAP.md`, search all usages, document it in the commit body. Prefer additive changes; if breaking, update all consumers in the same PR.
<!-- @end -->

## Verification

Run before every commit and fix every failure.

```bash
# Backend (src/backend/ changed)
dotnet build src/backend/MyProject.slnx -c Release && dotnet test src/backend/MyProject.slnx -c Release --no-build
<!-- @feature frontend -->

<!-- @feature audit -->
<!-- @feature auth -->
# Frontend (src/frontend/, AuditActions.cs or AppPermissions.cs changed)
<!-- @end -->
<!-- @feature !auth -->
# Frontend (src/frontend/ or AuditActions.cs changed)
<!-- @end -->
<!-- @end -->
<!-- @feature !audit -->
<!-- @feature auth -->
# Frontend (src/frontend/ or AppPermissions.cs changed)
<!-- @end -->
<!-- @feature !auth -->
# Frontend (src/frontend/ changed)
<!-- @end -->
<!-- @end -->
cd src/frontend && pnpm run test && pnpm run format && pnpm run lint && pnpm run check
<!-- @end -->
```
<!-- @feature frontend -->

`check` compiles the Paraglide messages itself and must report 0 errors.
<!-- @end -->

Runtime or visual changes: in the template (while `.claude/skills/init-verify/` exists) use `/init-verify`; the un-initialized AppHost has placeholder config. Derived projects: `dotnet run --project src/backend/MyProject.AppHost` (needs Docker).

## Pointers

- `.claude/README.md` - how the Claude Code setup fits together and why
<!-- @feature frontend -->
- `.claude/rules/{backend,frontend,infra}.md` - conventions and traps, loaded when matching files are read or written
<!-- @end -->
<!-- @feature !frontend -->
- `.claude/rules/{backend,infra}.md` - conventions and traps, loaded when matching files are read or written
<!-- @end -->
- `FILEMAP.md` - "when you change X, also update Y"
