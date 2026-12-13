# netrock-cli

**Generator for [netrock](https://github.com/fpindej/netrock) projects.** Pick features, preview the files, download a ZIP. Everything runs in your browser.

**[Try the generator](https://netrock.dev)** | [netrock (the source template)](https://github.com/fpindej/netrock) | [Buy me a coffee](https://buymeacoffee.com/fpindej)

> Built almost entirely with [Claude](https://claude.ai). netrock itself is heavily Claude-assisted too, distilled from patterns across personal projects. Issues and PRs are welcome at both repos.

## What it does

You pick a project name, a base port and the features you want. You get a .NET 10 Clean Architecture API, optionally with a SvelteKit frontend, that builds and passes its tests. The output matches what you would get by cloning netrock and running its `init.sh`, minus the features you left out. Nothing is uploaded: generation happens client-side.

The current templates track **netrock v1.6.1**.

## Try it

### Web (recommended)

Visit **[netrock.dev](https://netrock.dev)**: pick a preset or individual features, browse the generated files, download the ZIP. The page works on phones and desktops, the configuration lives in the URL so you can share it, and the site loads no third-party resources.

### CLI (local)

```bash
git clone https://github.com/fpindej/netrock-cli.git
cd netrock-cli
pnpm install
pnpm generate
```

The interactive CLI asks for a project name, a base port and the features. Output goes to `output/<ProjectName>/`. That folder sits inside the netrock-cli repository, so move the project out before running `./setup.sh` (or pass `--no-commit`).

### After downloading

```bash
cd your-project
./setup.sh        # or ./setup.ps1 on Windows
```

`setup.sh` finishes what netrock's `init.sh` does after copying files: restores tools and packages, builds, creates the `Initial` EF Core migration, runs the tests, commits the migration and then deletes itself. Run `./setup.sh --help` for the flags (`--no-migration`, `--no-build`, `--no-commit`, `--yes`).

Then start everything with Aspire (needs Docker):

```bash
dotnet run --project src/backend/YourProject.AppHost
```

## Features

Pick what you need. Dependencies are resolved automatically.

| Feature                | What it adds                                                                                                                                                                                                                                | Requires           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **Core**               | Clean Architecture layers, Result pattern, ProblemDetails with stable error codes, PostgreSQL + EF Core, health checks, Serilog + OpenTelemetry, rate limiting, security headers, architecture tests, CI and Docker workflows, project docs | (always included)  |
| **Aspire**             | Local orchestration of PostgreSQL, the API, the frontend and dependencies (RustFS, MailPit) with the Aspire dashboard                                                                                                                       | (always included)  |
| **Email (SMTP)**       | SMTP email service with Liquid templates                                                                                                                                                                                                    | Core               |
| **Authentication**     | Login, registration, JWT + refresh tokens, email verification, password reset, roles with levels and permissions, PII masking                                                                                                               | Email              |
| **Two-factor auth**    | TOTP 2FA with recovery codes                                                                                                                                                                                                                | Auth               |
| **External OAuth**     | Google, GitHub, Microsoft, Apple, Discord, Facebook, GitLab, LinkedIn, Slack, Twitch                                                                                                                                                        | Auth               |
| **Captcha**            | Cloudflare Turnstile on register and forgot password                                                                                                                                                                                        | Auth               |
| **Background jobs**    | Hangfire with PostgreSQL storage; with email, retried email delivery                                                                                                                                                                        | Core               |
| **File storage**       | S3-compatible storage (RustFS locally)                                                                                                                                                                                                      | Core               |
| **Avatar uploads**     | Avatar upload with image processing                                                                                                                                                                                                         | Auth, File storage |
| **Audit trail**        | Append-only audit events for security-sensitive actions                                                                                                                                                                                     | Core               |
| **Admin panel**        | User management, role levels, platform administration                                                                                                                                                                                       | Auth, Audit        |
| **SvelteKit frontend** | Svelte 5 reference client with Tailwind, shadcn-svelte and i18n that adapts to the features you pick                                                                                                                                        | Core               |
| **Claude agent team**  | `CLAUDE.md`, `FILEMAP.md`, 7 agents, path-scoped rules, a ship-pr workflow and lifecycle hooks                                                                                                                                              | Core               |
| **Claude skills**      | 20 skills for verification, PRs, releases and scaffolding                                                                                                                                                                                   | Claude agent team  |

### Presets

| Preset       | What's included                                              |
| ------------ | ------------------------------------------------------------ |
| **Minimal**  | Core API without authentication                              |
| **Standard** | Core, Auth, Jobs, Audit, Admin, Claude agent team and skills |
| **Full**     | Every backend feature with all OAuth providers               |

The frontend toggle is independent of the preset.

## How it works

1. **Feature resolution** - your selection is expanded with its dependencies
2. **File collection** - each enabled feature's manifest lists the template files it owns; a file inside a .NET project folder ships only with that project
3. **Marker processing** - `@feature` blocks are kept or stripped per your selection
4. **Naming** - `myproject` and `MyProject` are replaced with your slug and PascalCase name in paths and content, exactly like netrock's `init.sh`
5. **Ports and secrets** - every port is derived from the base port (default 13000, same offsets as `init.sh`), and the JWT key and encryption key are generated fresh

### Template markers

Template files stay valid, compilable code. Conditional sections use comment markers:

```csharp
// @feature auth
using MyProject.Infrastructure.Features.Authentication;
// @end

// @feature !auth
internal class MyProjectDbContext(DbContextOptions<MyProjectDbContext> options) : DbContext(options)
// @end
```

- `@feature name` keeps the block when the feature is on; `@feature !name` when it is off
- `@feature a+!b` keeps it only when every term holds
- Blocks nest; markers are removed from the output
- Markdown table rows can gate a single clause inline: `<!-- @feature id -->text<!-- @end -->`
- Comment styles: `//` (C#, TypeScript, JSON), `#` (YAML, shell), `<!-- -->` (HTML, Svelte, XML, Markdown)
- A file that ends up empty is left out

## Development

```bash
pnpm install
pnpm test          # core unit, snapshot and integration tests
pnpm build         # build all packages
pnpm check         # svelte-check for the web UI
pnpm generate      # interactive CLI
pnpm dev           # web UI on localhost
```

### Verifying the templates

```bash
# Diff the Full preset against a netrock clone initialized with init.sh
git clone --branch v1.6.1 https://github.com/fpindej/netrock.git /tmp/ref
(cd /tmp/ref && ./init.sh --name Acme --port 14000 --yes)
pnpm --filter @netrock/core build
pnpm tsx scripts/parity.ts --reference /tmp/ref --name Acme --port 14000

# Generate many feature combinations and run dotnet build + test and the
# frontend lint, check, test and build for each (slow)
pnpm tsx scripts/audit.ts --list
pnpm tsx scripts/audit.ts --jobs 4
```

CI runs the core tests, the web checks and a matrix of presets and feature combinations through `dotnet build`, `dotnet test` and the frontend checks.

## Project structure

```
netrock-cli/
  packages/
    core/        Pure TypeScript engine: feature graph, manifests, marker processor, naming, ports, secrets
    web/         SvelteKit static site (netrock.dev): generator workbench, FAQ, why, changelog and Atom feed
  scripts/
    generate.ts      interactive CLI
    generate-ci.ts   non-interactive generation for CI
    parity.ts        diff against an init.sh-initialized netrock clone
    audit.ts         feature combination matrix
    deploy.sh        Docker build + push
  templates/     the netrock skeleton with @feature markers
```

## Related

- **[netrock](https://github.com/fpindej/netrock)** - the .NET + SvelteKit template this generator is built from
- **[netrock.dev](https://netrock.dev)** - the live generator

## License

MIT
