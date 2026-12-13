# CLAUDE.md

Netrock CLI - TypeScript monorepo that generates .NET 10 Clean Architecture projects from templates.

```
packages/core   Pure TS engine: feature graph, template processor, namespace substitution
packages/web    SvelteKit static UI: feature picker, preset grid, ZIP download
packages/cli    (future) CLI interface
scripts/        generate.ts (interactive), generate-ci.ts (CI), parity.ts (diff vs netrock init), audit.ts (matrix verification), deploy.sh
templates/      about 1070 template files - the netrock skeleton with @feature conditional markers
```

## Hard Rules

- Prettier formatting enforced (tabs, single quotes, no trailing commas, 100 char width)
- Strict TypeScript: `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`
- ESM only (`"type": "module"`) - all imports use `.js` extensions
- pnpm only - never npm or yarn
- No em dashes - never use `---` anywhere. Use `-` or rewrite.
- No emojis anywhere
- Atomic commits: `type(scope): imperative description`. No `Co-Authored-By` lines.
- No dead code - remove unused imports, variables, files in the same commit

## Template System

- `@feature <id>` / `@end` comment markers gate content by feature
- Supports `//`, `#`, `<!-- -->` comment styles
- Negation: `@feature !id` includes content when feature is disabled
- Conjunction: `@feature a+!b` includes content only when every term holds
- Inline spans for one clause of a long line (Markdown table rows): `<!-- @feature id -->text<!-- @end -->` on a single line, no nesting; put the clause's separator inside the span
- Files marked `templated: true` in manifests get marker processing
- Files that become empty after processing are excluded from output
- `MyProject` is the namespace placeholder, replaced during generation

## Verification

```bash
# After any change to packages/core
pnpm test && pnpm build

# After any change to packages/web
pnpm --filter @netrock/web check

# Full check
pnpm test && pnpm build && pnpm check

# Audit feature combinations (slow - generates + builds + tests .NET projects)
pnpm tsx scripts/audit.ts
```

## Adding a Feature

1. Define in `packages/core/src/features/definitions.ts` (id, deps, group)
2. Create manifest in `packages/core/src/manifests/<feature>.ts` (file list + templated flags)
3. Register in `packages/core/src/manifests/index.ts`
4. Add template files to `templates/`
5. Gate cross-cutting content with `@feature` markers in existing templates
6. Add CI matrix entry in `.github/workflows/ci.yml`

## Key Files

| File                                                         | Purpose                                             |
| ------------------------------------------------------------ | --------------------------------------------------- |
| `packages/core/src/features/definitions.ts`                  | Feature definitions with dependency graph           |
| `packages/core/src/manifests/`                               | Per-feature file lists and templated flags          |
| `packages/core/src/engine/processor.ts`                      | `@feature` marker processing logic                  |
| `packages/core/src/engine/generator.ts`                      | Main generation entry point                         |
| `packages/core/src/presets/index.ts`                         | Minimal, Standard, Full presets                     |
| `packages/core/src/engine/placeholders.ts`                   | Ports and `{INIT_*}` placeholders                   |
| `scripts/parity.ts`                                          | Diff against an init.sh-initialized netrock         |
| `scripts/audit.ts`                                           | Feature combination build/test matrix               |
| `packages/web/src/lib/state/config.svelte.ts`                | Generator config state (SSR-safe)                   |
| `packages/web/src/lib/state/engine.svelte.ts`                | Worker lifecycle, file lists, ZIP download          |
| `packages/web/src/lib/components/workbench/Workbench.svelte` | Generator workbench: project panel + feature column |
| `packages/web/src/lib/motion.ts`                             | Animation adapter, the only animejs import          |
| `.github/workflows/ci.yml`                                   | Unit tests + dotnet build/test matrix               |
| `scripts/deploy.sh`                                          | Docker build + push to Docker Hub                   |

## Web UI Design Rules

All changes to `packages/web` must follow these rules. Do not ask - just enforce them.

### Rendering and Performance

- Every route is prerendered with SSR on. Pure content routes (`/faq`, `/why`, `/changelog`, `/404`) set `csr = false`
- Content is readable without JavaScript. Browser-only code runs in `onMount` or behind a `typeof window` check; stores have no side effects at import
- Route code never imports templates. Templates are a hashed static asset loaded by `generator.worker.ts`; generation and ZIP building run only in the worker
- Budgets (checked by `scripts/check-budgets.ts`): initial JS on `/` 90 KB gzip or less, CSS 20 KB or less, one font file 45 KB or less, LCP under 1.5s, CLS under 0.02
- No third-party requests of any kind (fonts, APIs, analytics, images). The site promises that nothing leaves the browser

### Responsiveness

- Pixel-perfect at 320, 375, 768, 1024, 1280, 1920 and 2560 wide, portrait and landscape
- Two layout shapes only: single column below 1024px, two columns from 1024px. Do not add a third
- No horizontal overflow anywhere. Wide content (tree, file viewer, diagrams, tables) scrolls inside its own `overflow-x-auto` region that is focusable (`tabindex="0"`) and named (`aria-label`)
- No clipped content at 320px; no fixed heights on text containers; `min-w-0` on grid and flex children; never `100vw`
- Dialogs and panels use `max-h-dvh` with internal scroll and safe-area padding
- Sticky chrome is removed when the viewport is shorter than 480px

### Touch Targets

- Size by input type, not width: `pointer-coarse:min-h-11` (44px) on every interactive element, 48px for list rows
- Fine pointers may be compact (32px default) but never below 24px (WCAG 2.5.8). Never `min-h-0` on a control
- Invisible hit areas are fine for SVG; verify with `(size_in_svg_units * render_scale) >= 44`

### Visual Standards

- Dark theme only, with `color-scheme: dark` and an inline `background` on `<html>` so there is no white flash
- Semantic tokens from `app.css` only; no raw hex in components
- Text tokens reach 4.5:1 on every surface they appear on; control borders and focus rings reach 3:1. Record the ratio next to each token in `app.css`
- Minimum text size 12px. `tabular-nums` on counts, ports and sizes
- Sans is the system stack. Mono is the single self-hosted JetBrains Mono file, used for labels, stats, paths, commands and code; prose and headings use sans
- Custom `focus-visible` ring (2px `accent-hi`, 2px offset) everywhere; remove the browser outline only where it is replaced
- Status is never color alone: pair color with an icon and text
- No information is available only on hover. Use inline disclosures; tooltips may only repeat visible content

### Motion

- Motion explains a state change (selection, diff, panel swap, count). It never decorates
- Nothing animates above the fold on load, and the LCP element never animates. No infinite or looping animation
- Content is visible by default. Only `[data-reveal]` elements below the fold are pre-hidden, and only under `html.motion`, which the inline head script sets when JS runs and reduced motion is off; a 1500ms failsafe removes it
- Prefer CSS transitions (120ms hover, 180ms state, 240ms panel). animejs is imported only by `src/lib/motion.ts` (dynamically); components call the adapter, never animejs
- `prefers-reduced-motion: reduce` resolves every animation instantly, turns off smooth scrolling and stops number tweens

### Accessibility

- WCAG 2.2 AA is the bar
- Native controls first: radios and checkboxes inside `fieldset`/`legend`, `<details>` for disclosures, native `<dialog>` with `showModal()` for modals, APG pattern for tabs
- One polite live region for state changes; `role="alert"` only for blocking errors
- `scroll-padding` matches the sticky header and bottom bar (WCAG 2.4.11)
- No single-character shortcuts, no drag-only interactions, no time limits
- Disabled reasons stay discoverable: prefer `aria-disabled` plus `aria-describedby` over `disabled`

### Copy and Facts

- Counts and product facts in the UI (features, files, agents, skills, rules, versions) come from the build-time stats module or `@netrock/core`, never typed into copy
- Proof links to template files are validated at build; a missing path fails the build
- No em dashes, no emojis. Facts match the NETrock release named in the header

### Framework Independence

- Only public APIs: `+page`/`+layout` options, `+server.ts` with `prerender`, standard `new Worker(new URL(...), { type: 'module' })`, plain Vite plugin hooks
- URL state goes through `src/lib/urlState.ts` only; `$app/*` is imported only in `+layout.svelte`
- Superuser credentials are never written to the URL, storage or logs

### Before Shipping

- `pnpm build` and `pnpm --filter @netrock/web check` (0 errors, 0 warnings)
- `pnpm --filter @netrock/web test` (URL round-trips) and `pnpm tsx scripts/check-budgets.ts`
- axe (Playwright) on every route at 320, 768 and 1280 with zero violations
- Keyboard-only pass: cold load to downloaded ZIP
- Reduced-motion pass and a no-JS pass (content readable)
- Update version + CHANGELOG.md for user-visible changes

## Versioning & Changelog

Version bumps and changelog entries are required for generator changes. The changelog is user-facing - it appears on netrock.dev/changelog.

### When to bump

| Change                                                                                      | Version                                            | Changelog?          |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------- |
| New feature in generated projects (new feature, new template files, new `@feature` markers) | **Minor** (0.X.0)                                  | Yes                 |
| New web UI feature (wizard, dependency graph, animations)                                   | **Minor** (0.X.0)                                  | Yes                 |
| Bug fix in generated output (wrong markers, missing files, build failures)                  | **Patch** (0.0.X)                                  | Yes                 |
| Bug fix in web UI (layout, responsiveness, broken interactions)                             | **Patch** (0.0.X)                                  | Yes                 |
| Syncing template files from netrock source repo (PRs)                                       | **Minor** if new content, **Patch** if corrections | Yes                 |
| SEO, meta tags, favicons, OG images                                                         | **Patch** unless significant                       | Yes if user-visible |
| Internal refactoring (manifest restructuring, test updates, snapshot updates)               | No bump                                            | No                  |
| CLAUDE.md or docs-only changes                                                              | No bump                                            | No                  |
| Dependency updates (pnpm, animejs, etc.)                                                    | No bump                                            | No                  |

### What goes in the changelog

Focus on what users experience:

- **Generated project changes** are the most important (new features, fixed gating, new templates)
- **Web UI changes** matter when they affect the generator experience (wizard, graph, download)
- **Do not log** internal refactoring, snapshot updates, CI changes, or CLAUDE.md edits

### Changelog format

```markdown
## [X.Y.Z] - YYYY-MM-DD

### Added

- New capability or feature

### Changed

- Modified existing behavior

### Fixed

- Bug fix
```

Bump both `packages/core/package.json` and `packages/web/package.json` together. They share the same version.

## Template Sync

Templates are synced manually from `fpindej/netrock` (the source project) with the `sync-templates` skill. Last synced: netrock `7d18756` (v1.6.1).

- Templates mirror upstream verbatim apart from `@feature` markers, including upstream punctuation such as en dashes; `templates/` is excluded from Prettier
- Sync with a three-way merge per file (ours = template, base = last synced netrock commit, theirs = netrock HEAD), then gate new conditional sections with markers
- Update the relevant manifest's file list; a file inside a .NET project folder only ships when that project's `.csproj` does
- Generated projects mirror netrock after `init.sh`: ports derive from the base port (default 13000) with the same offsets, and `{INIT_*}` placeholders are filled by `substitutePlaceholders`
- Verify: `pnpm test && pnpm build`, then `pnpm tsx scripts/parity.ts --reference <init'd netrock clone>` (0 unintended differences), then `pnpm tsx scripts/audit.ts`
- Record the new last-synced commit here
