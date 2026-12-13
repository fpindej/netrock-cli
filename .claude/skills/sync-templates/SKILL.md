---
description: Sync template files from the source netrock repo
user-invocable: true
argument-hint: '[netrock release tag, PR number or description]'
---

# /sync-templates

Syncs template files from the source project (fpindej/netrock) into this generator's `templates/` directory.

The source repo is a local clone of `fpindej/netrock` (usually `~/netrock`). Read it only; never change it. The netrock commit the templates were last synced from is recorded in the Template Sync section of `CLAUDE.md`.

## Steps

1. **Scope the change**: list what changed upstream since the last synced commit.
   - `git -C ~/netrock log --oneline <last-synced>..<target>` and `gh release view <tag> -R fpindej/netrock` for every release in between.
   - Read the upgrade notes: they name new placeholders, ports, migrations and renamed interfaces.

2. **Three-way merge** every template file that exists upstream at both commits:
   - base = upstream file at the last synced commit, ours = `templates/<path>`, theirs = upstream file at the target.
   - `git merge-file -p templates/<path> base theirs` keeps our `@feature` markers and applies upstream edits. Resolve conflicts by hand, keeping every marker.
   - A clean merge is not proof: new upstream code inside a gated file may reference a feature that is off. Gate it.

3. **New upstream files**: copy them, decide which feature owns each one and register it in that feature's manifest (`packages/core/src/manifests/*.ts`). Set `templated: true` only when the file contains `@feature` markers.

4. **Deleted upstream files**: delete them from `templates/` and from the manifests in the same commit.

5. **Template repo machinery is not copied**: `init.sh`, `init.ps1`, `.init/` (its `overlay/` files replace the template-identity files instead), `docs/initialization.md`, `docs/sessions/2*.md`, `.claude/skills/init-verify/`, and the template-only workflows. Generated projects get the post-init state.

6. **Placeholders**: new `{INIT_*}` placeholders must be substituted by `substitutePlaceholders` in `packages/core/src/engine/placeholders.ts` (extend `PlaceholderValues` and the generator call if the value needs a new source), and the output test must stay free of `{INIT_` and `MyProject`.

7. **Update snapshots**: `pnpm --filter @netrock/core exec vitest run --update`

8. **Verify**:
   - `pnpm test && pnpm build`
   - Initialize a throwaway clone of netrock with `./init.sh --name Acme --port 14000 --yes`, generate the full preset with the same name and port, and diff the two trees. Every difference must be an intended feature-gating effect or listed in `scripts/parity.ts`.
   - `pnpm tsx scripts/audit.ts` builds and tests every preset and the feature matrix.

9. Commit: `feat(templates): sync {description} from netrock {tag or PR}`, and record the new synced commit in `CLAUDE.md`.

## Key Rules

- NEVER lose existing `@feature` markers - they are the core value of this generator
- Non-templated files can be copied directly
- Always run tests after sync - snapshot failures reveal missed markers
- `Directory.Packages.props` is `templated: true` (has @feature markers) - never direct copy
