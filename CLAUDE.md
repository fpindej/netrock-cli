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

| File                                               | Purpose                                     |
| -------------------------------------------------- | ------------------------------------------- |
| `packages/core/src/features/definitions.ts`        | Feature definitions with dependency graph   |
| `packages/core/src/manifests/`                     | Per-feature file lists and templated flags  |
| `packages/core/src/engine/processor.ts`            | `@feature` marker processing logic          |
| `packages/core/src/engine/generator.ts`            | Main generation entry point                 |
| `packages/core/src/presets/index.ts`               | Minimal, Standard, Full presets             |
| `packages/core/src/engine/placeholders.ts`         | Ports and `{INIT_*}` placeholders           |
| `scripts/parity.ts`                                | Diff against an init.sh-initialized netrock |
| `scripts/audit.ts`                                 | Feature combination build/test matrix       |
| `packages/web/src/lib/stores/generator.svelte.ts`  | Reactive UI state                           |
| `packages/web/src/lib/components/StackStep.svelte` | Feature picker + preset grid                |
| `.github/workflows/ci.yml`                         | Unit tests + dotnet build/test matrix       |
| `scripts/deploy.sh`                                | Docker build + push to Docker Hub           |

## Web UI Design Rules

All changes to `packages/web` must follow these rules. Do not ask - just enforce them.

### Responsiveness

- Pixel-perfect on phones (320px), tablets (768px), desktops (1280px+), and ultrawide
- Both portrait and landscape orientations
- No horizontal overflow anywhere - use `overflow-x-auto` for wide content (graphs, tables)
- No clipped content - verify on smallest viewport (320px)
- Use Tailwind responsive prefixes (`sm:`, `md:`, `lg:`) for breakpoint-specific sizing
- No overflow on dialogs, modals, tooltips, or expandable sections

### Touch Targets

- Minimum **44px** touch target on all interactive elements (buttons, links, toggles) on mobile
- Use `min-h-[44px]` on mobile, `sm:min-h-0` on desktop for compact mode
- Invisible hit areas (transparent rects) are acceptable for SVG elements
- Verify with pixel math: `(element_size_in_svg_units * render_scale) >= 44px`

### Visual Standards

- Dark theme only - all colors from `app.css` theme variables
- No white flash - inline `background` on `<html>` for instant dark paint
- No browser default focus rings - use custom `focus-visible` styles with accent color
- Monospace font (`font-mono`) for labels, stats, and technical text
- Touch-friendly spacing on mobile, compact on desktop
- Tooltips only on hover-capable devices (`@media (hover: hover)`)

### Anime.js

- Use `animate` and `stagger` from `animejs` (v4 named exports, not default)
- Easing names: `outCubic`, `inCubic`, `outQuad`, `outExpo` (no `ease` prefix)
- Entrance animations: stagger + opacity + translateX/Y
- Step transitions: slide + fade (200-300ms)
- Animated elements start at `opacity: 0` in CSS to prevent flash before anime.js runs
- Use `anim-up` class for fade-up entrance, `animate-card` for cards, `animate-pill` for pills
- Be consistent: if one element animates in, everything on that step should animate in

### Before Shipping

- Verify no content clipping on 320px viewport
- Verify touch targets on all interactive elements
- Verify no horizontal overflow on any screen size
- Verify animations don't flash (elements hidden before anime.js takes over)
- Run `pnpm build` + `pnpm --filter @netrock/web check` (0 errors, 0 warnings)
- Update version + CHANGELOG.md for feature changes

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
