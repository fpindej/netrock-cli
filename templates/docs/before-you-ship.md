# Before You Ship

<!-- @feature frontend -->
> **Covers:** what to configure and run for the first production deploy. **Read this if:** the app works locally and you are deploying the API and frontend containers.
<!-- @end -->
<!-- @feature !frontend -->
> **Covers:** what to configure and run for the first production deploy. **Read this if:** the app works locally and you are deploying the API container.
<!-- @end -->

**TL;DR**
<!-- @feature frontend -->
- Production config is environment variables on two containers: the API and the frontend. Set them however your platform supports it (env files, UI, secrets manager).
<!-- @end -->
<!-- @feature !frontend -->
- Production config is environment variables on the API container. Set them however your platform supports it (env files, UI, secrets manager).
<!-- @end -->
<!-- @feature auth -->
<!-- @feature oauth -->
- Init generated a random JWT key and OAuth encryption key and wrote them into `appsettings.json` (and committed it to git). Replace both with secrets from your secret store.
<!-- @end -->
<!-- @feature !oauth -->
- Init generated a random JWT key and wrote it into `appsettings.json` (and committed it to git). Replace it with a secret from your secret store.
<!-- @end -->
<!-- @end -->
- Migrations only auto-apply in Development: apply them yourself before the first deploy.
<!-- @feature auth -->
- Bootstrap the Superuser with `Seed__Users__0__*`, then remove those vars.
<!-- @end -->
- The API refuses to start with `AllowAllOrigins=true` outside Development.

The path from a working local setup to a first production deploy, grouped from the checklist below.

```mermaid
flowchart TB
    subgraph setup["Configure"]
<!-- @feature auth -->
<!-- @feature oauth -->
<!-- @feature captcha -->
        config["Config and secrets<br/>ASPNETCORE_ENVIRONMENT, JWT,<br/>OAuth key, CORS, DB, CAPTCHA"]
<!-- @end -->
<!-- @feature !captcha -->
        config["Config and secrets<br/>ASPNETCORE_ENVIRONMENT, JWT, OAuth key, CORS, DB"]
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth -->
<!-- @feature captcha -->
        config["Config and secrets<br/>ASPNETCORE_ENVIRONMENT, JWT, CORS, DB, CAPTCHA"]
<!-- @end -->
<!-- @feature !captcha -->
        config["Config and secrets<br/>ASPNETCORE_ENVIRONMENT, JWT, CORS, DB"]
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
<!-- @feature oauth -->
<!-- @feature captcha -->
        config["Config and secrets<br/>ASPNETCORE_ENVIRONMENT, OAuth key, CORS, DB, CAPTCHA"]
<!-- @end -->
<!-- @feature !captcha -->
        config["Config and secrets<br/>ASPNETCORE_ENVIRONMENT, OAuth key, CORS, DB"]
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth -->
<!-- @feature captcha -->
        config["Config and secrets<br/>ASPNETCORE_ENVIRONMENT, CORS, DB, CAPTCHA"]
<!-- @end -->
<!-- @feature !captcha -->
        config["Config and secrets<br/>ASPNETCORE_ENVIRONMENT, CORS, DB"]
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature auth -->
        dpkeys["Data Protection keys<br/>(your decision)"]
<!-- @end -->
<!-- @feature email -->
        email["Email<br/>Email__Enabled=true, Email__Smtp__*<br/>Email__FrontendBaseUrl"]
<!-- @end -->
<!-- @feature file-storage -->
        storage["File storage<br/>FileStorage__*"]
<!-- @end -->
    end
<!-- @feature auth -->
    deploy["Deploy<br/>migrations applied first,<br/>Seed__Users__0__* seeds the Superuser"]
<!-- @end -->
<!-- @feature !auth -->
    deploy["Deploy<br/>migrations applied first"]
<!-- @end -->
<!-- @feature oauth -->
<!-- @feature auth -->
    verify["Verify<br/>/health/ready<br/>OAuth providers<br/>drop Seed vars"]
<!-- @end -->
<!-- @feature !auth -->
    verify["Verify<br/>/health/ready<br/>OAuth providers"]
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth -->
<!-- @feature auth -->
    verify["Verify<br/>/health/ready<br/>drop Seed vars"]
<!-- @end -->
<!-- @feature !auth -->
    verify["Verify<br/>/health/ready"]
<!-- @end -->
<!-- @end -->

    setup --> deploy
    deploy --> verify
```

The numbered order is in [First Deploy](#first-deploy).

## Environment Behaviour

Some behaviour depends on `ASPNETCORE_ENVIRONMENT`:

| Behaviour | Development | Every other environment |
|---|---|---|
| `AllowAllOrigins=true` | Allowed | The API refuses to start |
| Database migrations | Applied automatically | Apply them yourself |
| HSTS | Off (HTTP) | On |
<!-- @feature jobs -->
<!-- @feature auth -->
<!-- @feature admin -->
<!-- @feature frontend -->
| Hangfire dashboard | On | Off: platform operators use the Jobs page in the admin UI's Platform section or `/api/v1/admin/jobs/*` |
<!-- @end -->
<!-- @feature !frontend -->
| Hangfire dashboard | On | Off: platform operators use `/api/v1/admin/jobs/*` |
<!-- @end -->
<!-- @end -->
<!-- @feature !admin -->
| Hangfire dashboard | On | Off: platform operators use `/api/v1/admin/jobs/*` |
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
| Hangfire dashboard | On | Off: no remote job management ships; put the dashboard behind your own auth or add admin job endpoints |
<!-- @end -->
<!-- @end -->
<!-- @feature email -->
| Email | On (`Email__Enabled=true`); under Aspire it goes to MailPit | Off until you set `Email__Enabled=true` ([Email](#email)) |
<!-- @end -->

## Must Do

| Item | Set | Container | Notes |
|---|---|---|---|
| Environment | `ASPNETCORE_ENVIRONMENT=Production` | API | [Environment Behaviour](#environment-behaviour) |
| Database | `ConnectionStrings__Database` | API | Production PostgreSQL |
<!-- @feature auth -->
| JWT secret | `Authentication__Jwt__Key` | API | 64+ random chars: `openssl rand -base64 64` |
<!-- @end -->
<!-- @feature oauth -->
| OAuth encryption key | `Authentication__ExternalProviders__EncryptionKey` | API | 32+ chars: `openssl rand -base64 32`. Otherwise OAuth secrets stay under the committed init key |
<!-- @end -->
| CORS origins | `Cors__AllowedOrigins__0` (`__1`, ... for more) | API | Your production domain |
<!-- @feature frontend -->
| Frontend origin | `ORIGIN=https://your-domain.com` | Frontend | Correct SvelteKit URLs ([Troubleshooting](troubleshooting.md#sveltekit-csrf-errors-in-production-403-cross-site-post-form-submissions-are-forbidden)) |
<!-- @end -->
<!-- @feature email -->
| Links in emails | `Email__FrontendBaseUrl` | API | Your domain, for verification and reset links |
<!-- @end -->
<!-- @feature email -->
| Email delivery | `Email__Enabled=true`, `Email__Smtp__*` | API | Off by default outside Development ([Email](#email)) |
<!-- @end -->
<!-- @feature captcha+frontend -->
| CAPTCHA | `Captcha__SecretKey` (API), `TURNSTILE_SITE_KEY` (frontend) | Both | Replace the Turnstile dev keys; site key read at runtime |
<!-- @end -->
<!-- @feature captcha+!frontend -->
| CAPTCHA | `Captcha__SecretKey` | API | Replace the Turnstile dev secret key |
<!-- @end -->
<!-- @feature file-storage -->
| File storage | `FileStorage__*` | API | [File Storage](#file-storage) |
<!-- @end -->
| Proxy trust | `Hosting__ReverseProxy__Trusted*__0` | API | [Proxy Trust](#proxy-trust) |
<!-- @feature auth -->
| Platform operator | `Seed__Users__0__*` | API | [Bootstrap the Platform Operator](#bootstrap-the-platform-operator) |
<!-- @end -->
<!-- @feature oauth -->
| OAuth providers | Admin UI | None | After the first deploy ([OAuth Providers](#oauth-providers)) |
<!-- @end -->
<!-- @feature auth -->
| Data Protection keys | Your decision | Database | [Data Protection Keys](#data-protection-keys) |
<!-- @end -->

<!-- @feature email -->
### Email

<!-- @feature jobs -->
Set `Email__Enabled=true` (it is `false` in `appsettings.json`) and configure a real SMTP provider with `Email__Smtp__*`. The full rendered email, links included, is stored as a job payload in the `hangfire` schema until the job expires, so protect database access and backups.
<!-- @end -->
<!-- @feature !jobs -->
Set `Email__Enabled=true` (it is `false` in `appsettings.json`) and configure a real SMTP provider with `Email__Smtp__*`.
<!-- @end -->

<details>
<summary>How delivery works</summary>

<!-- @feature jobs -->
- With `JobScheduling__Enabled=true` (default), emails are Hangfire jobs retried on SMTP failure. Successful jobs expire after 24 hours by default; failed jobs stay until deleted.
<!-- @end -->
- With `Email__Enabled=false`, `NoOpEmailService` discards emails, logging the subject (Information) and body lengths (Debug), never the recipient or body.

</details>

<!-- @end -->
<!-- @feature file-storage -->
### File Storage

<!-- @feature claude-skills -->
Point the API at any S3-compatible provider (AWS S3, Cloudflare R2, DigitalOcean Spaces, Backblaze B2) with `FileStorage__Endpoint`, `FileStorage__AccessKey`, `FileStorage__SecretKey`, `FileStorage__BucketName`, `FileStorage__Region` (if needed) and `FileStorage__UseSSL=true`. Use the `/manage-file-storage` skill for provider-specific values (such as `Region=auto` on R2) or to remove file storage.
<!-- @end -->
<!-- @feature !claude-skills -->
Point the API at any S3-compatible provider (AWS S3, Cloudflare R2, DigitalOcean Spaces, Backblaze B2) with `FileStorage__Endpoint`, `FileStorage__AccessKey`, `FileStorage__SecretKey`, `FileStorage__BucketName`, `FileStorage__Region` (if needed, such as `Region=auto` on R2) and `FileStorage__UseSSL=true`.
<!-- @end -->

<details>
<summary>AWS S3 checksums</summary>

`RequestChecksumCalculation` and `ResponseChecksumValidation` are `WHEN_REQUIRED` in `src/backend/MyProject.Infrastructure/Features/FileStorage/Extensions/ServiceCollectionExtensions.cs` for broad compatibility. On AWS S3, switch both to `WHEN_SUPPORTED` for end-to-end integrity checksums. `AWS_*_CHECKSUM_*` env vars do not override them.

</details>

<!-- @end -->
### Proxy Trust

Behind nginx or a load balancer, list trusted proxies so rate limiting sees real client IPs. Both are arrays (`__0`, `__1`, ...):

| Variable | Takes |
|---|---|
| `Hosting__ReverseProxy__TrustedNetworks__0` | CIDR blocks |
| `Hosting__ReverseProxy__TrustedProxies__0` | Single IP addresses |
<!-- @feature frontend -->

Browser requests reach the API through the SvelteKit proxy, which sets `X-Forwarded-For` from the address it sees. Trust the frontend container's network on the API. If a reverse proxy sits in front of the frontend, also set `XFF_DEPTH` on the frontend container to the number of proxy hops.
<!-- @end -->

<!-- @feature auth -->
### Data Protection Keys

Reset<!-- @feature !admin --> and verification<!-- @end --><!-- @feature admin -->, verification and invitation<!-- @end --> links are signed with keys in `auth.DataProtectionKeys` (in the `Initial` migration), so they survive redeploys and work across instances. The keys are stored unencrypted: restrict database read access or encrypt them at rest with a certificate or KMS. See [Security](security.md#data-protection--audit).

<details>
<summary>Project initialized before the table existed</summary>

```bash
dotnet ef migrations add AddDataProtectionKeys --project src/backend/MyProject.Infrastructure --startup-project src/backend/MyProject.WebApi --output-dir Persistence/Migrations
```

Its first deploy starts a new key ring, so earlier links stop working and users request new ones.

</details>

### Bootstrap the Platform Operator

Set these on the API container to create the first Superuser:

```env
Seed__Users__0__Email=...
Seed__Users__0__Password=...
Seed__Users__0__Role=Superuser
```

<!-- @feature admin -->
Seeding is the only way to create or restore an operator; the API never assigns Superuser. Remove the vars once the operators exist: while set, every startup re-grants the role to a confirmed account with that email (unconfirmed accounts are skipped with a warning), undoing demotions. Create Admins through the UI.
<!-- @end -->
<!-- @feature !admin -->
Seeding is the only way to create or restore an operator; the API never assigns Superuser. Remove the vars once the operators exist: while set, every startup re-grants the role to a confirmed account with that email (unconfirmed accounts are skipped with a warning), undoing demotions.
<!-- @end -->

<!-- @end -->
<!-- @feature oauth -->
### OAuth Providers

After the first deploy, sign in as the Superuser and configure OAuth providers in the admin UI's Platform section, using a client ID and secret from each provider's developer console. Enable, disable, test and update them without redeploying.

<!-- @end -->
## Build the Images

<!-- @feature frontend -->
The project does not prescribe an orchestrator, pipeline or registry. Both images run as non-root.
<!-- @end -->
<!-- @feature !frontend -->
The project does not prescribe an orchestrator, pipeline or registry. The image runs as non-root.
<!-- @end -->

| Image | Dockerfile | Port |
|---|---|---|
| API | `src/backend/MyProject.WebApi/Dockerfile` | 8080 |
<!-- @feature frontend -->
| Frontend | `src/frontend/Dockerfile` | 3000 |
<!-- @end -->

The API image strips `appsettings.Development.json` and `appsettings.Testing.json` and includes a health probe binary.

## First Deploy

<!-- @feature auth -->
<!-- @feature oauth -->
<!-- @feature frontend -->
1. Set the [Must Do](#must-do) variables, including `Seed__Users__0__*`.
2. Apply the migrations to the production database (they only auto-apply in Development).
3. Deploy the API and frontend containers ([images](#build-the-images)). Startup seeds the Superuser.
4. Check `/health/ready` ([Monitoring](#monitoring)).
5. Sign in as the Superuser and configure [OAuth providers](#oauth-providers).
6. Remove the `Seed__Users__0__*` vars.
<!-- @end -->
<!-- @feature !frontend -->
1. Set the [Must Do](#must-do) variables, including `Seed__Users__0__*`.
2. Apply the migrations to the production database (they only auto-apply in Development).
3. Deploy the API container ([images](#build-the-images)). Startup seeds the Superuser.
4. Check `/health/ready` ([Monitoring](#monitoring)).
5. Sign in as the Superuser and configure [OAuth providers](#oauth-providers).
6. Remove the `Seed__Users__0__*` vars.
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth -->
<!-- @feature frontend -->
1. Set the [Must Do](#must-do) variables, including `Seed__Users__0__*`.
2. Apply the migrations to the production database (they only auto-apply in Development).
3. Deploy the API and frontend containers ([images](#build-the-images)). Startup seeds the Superuser.
4. Check `/health/ready` ([Monitoring](#monitoring)).
5. Remove the `Seed__Users__0__*` vars.
<!-- @end -->
<!-- @feature !frontend -->
1. Set the [Must Do](#must-do) variables, including `Seed__Users__0__*`.
2. Apply the migrations to the production database (they only auto-apply in Development).
3. Deploy the API container ([images](#build-the-images)). Startup seeds the Superuser.
4. Check `/health/ready` ([Monitoring](#monitoring)).
5. Remove the `Seed__Users__0__*` vars.
<!-- @end -->
<!-- @end -->
<!-- @end -->
<!-- @feature !auth -->
<!-- @feature oauth -->
<!-- @feature frontend -->
<!-- @end -->
<!-- @feature !frontend -->
<!-- @end -->
<!-- @end -->
<!-- @feature !oauth -->
<!-- @feature frontend -->
1. Set the [Must Do](#must-do) variables.
2. Apply the migrations to the production database (they only auto-apply in Development).
3. Deploy the API and frontend containers ([images](#build-the-images)).
4. Check `/health/ready` ([Monitoring](#monitoring)).
<!-- @end -->
<!-- @feature !frontend -->
1. Set the [Must Do](#must-do) variables.
2. Apply the migrations to the production database (they only auto-apply in Development).
3. Deploy the API container ([images](#build-the-images)).
4. Check `/health/ready` ([Monitoring](#monitoring)).
<!-- @end -->
<!-- @end -->
<!-- @end -->

## Should Do

### TLS Termination

The containers serve plain HTTP. Terminate TLS in a reverse proxy (nginx, Caddy, Traefik) or your platform, then set up [Proxy Trust](#proxy-trust). `Hosting__ForceHttps` (default `true`) does not enable HTTPS: it makes the API treat every request as HTTPS, for TLS-terminating proxies that connect over plain HTTP.

### Logging

Set `OTEL_EXPORTER_OTLP_ENDPOINT` to your OpenTelemetry collector (Grafana, Datadog, ...). Locally, logs show in the Aspire Dashboard.

### Rate Limits

Review the `appsettings.json` defaults for your traffic. See [Security](security.md#rate-limits).

### Backups

Automate PostgreSQL backups.

### Monitoring

<!-- @feature file-storage -->
Monitor `/health`, `/health/ready` and `/health/live`. `/health/ready` checks PostgreSQL, plus S3 when `FileStorage__Endpoint` is set.
<!-- @end -->
<!-- @feature !file-storage -->
Monitor `/health`, `/health/ready` and `/health/live`. `/health/ready` checks PostgreSQL.
<!-- @end -->

<!-- @feature frontend -->
## Frontend SEO and Metadata

- **SEO meta tags:** the root layout sets default Open Graph and Twitter Card tags from `app_name` and `meta_description`; update them in `src/frontend/src/messages/{locale}/core.json`. Add per-page `og:title` and `og:description` in `<svelte:head>` on key public pages.
- **Open Graph image:** add an `og:image` tag in the root layout with an absolute URL to a 1200x630px image in `static/`.
- **Sitemap:** add public routes in `src/frontend/src/routes/sitemap.xml/+server.ts` (only the root by default).
- **Webmanifest:** update `name` and `short_name` in `src/frontend/static/site.webmanifest`.

<!-- @end -->
<!-- @feature auth -->
## Running More Than One API Instance

Signed links work on every instance, but cached security stamps delay permission changes on other instances by up to 5 minutes. See [Security](security.md#what-you-still-own).

<!-- @end -->
Back to the [README](../README.md) / [docs index](../README.md#documentation).
