var builder = DistributedApplication.CreateBuilder(args);

var frontendPort = int.TryParse(builder.Configuration["Ports:Frontend"], out var fp) ? fp : 13000;
var apiPort = int.TryParse(builder.Configuration["Ports:Api"], out var ap) ? ap : 13002;

// Derive infrastructure ports from the base (frontend) port so the entire
// stack lives in one predictable range - no collisions between projects.
// The Aspire dashboard (+1), its OTLP endpoint (+9) and resource service (+10)
// are set by init in Properties/launchSettings.json; keep resources off them.
var pgAdminPort = frontendPort + 3;
var postgresPort = frontendPort + 4;
// @feature file-storage
var storagePort = frontendPort + 5;
var storageConsolePort = frontendPort + 6;
// @end
// @feature email
var mailpitSmtpPort = frontendPort + 7;
var mailpitHttpPort = frontendPort + 8;
// @end

// ── Infrastructure ──────────────────────────────────────────────────────────
// Container resources use session lifetime (default) - containers stop on
// Ctrl+C and restart on next run. Named data volumes persist across restarts,
// so database and file data survive. Explicit passwords ensure new containers
// can mount existing volumes without credential mismatch.

var pgPassword = builder.AddParameter("postgres-password", secret: true);
// @feature file-storage
var storageUser = builder.AddParameter("storage-user");
var storagePassword = builder.AddParameter("storage-password", secret: true);
// @end
// @feature auth
var jwtSecret = builder.AddParameter("jwt-secret", secret: true);
// @end

var postgres = builder.AddPostgres("db", password: pgPassword)
    .WithEndpoint("tcp", e => e.Port = postgresPort)
    .WithDataVolume("{INIT_PROJECT_SLUG}-db-data");

// pgAdmin only for local development
if (builder.ExecutionContext.IsRunMode)
{
    postgres.WithPgAdmin(pgAdmin => pgAdmin.WithEndpoint("http", e => e.Port = pgAdminPort));
}

var db = postgres.AddDatabase("Database");
// @feature file-storage

// RustFS (S3-compatible). The API creates the bucket itself on the first S3 health
// check (/health, /health/ready) or the first upload, whichever comes first, so no
// AddBucket here. The volume name differs from the old MinIO one on purpose: RustFS
// runs as UID 10001 and may fail on a MinIO volume, blocking the stack via WaitFor.
var storage = builder.AddRustFs("storage",
        accessKey: storageUser,
        secretKey: storagePassword,
        port: storagePort,
        consolePort: storageConsolePort)
    .WithImageTag("1.0.7")
    .WithDataVolume("{INIT_PROJECT_SLUG}-rustfs-data");
// @end

// ── API ─────────────────────────────────────────────────────────────────────
// Migrations and seeding are handled by the API on startup (development only).
// See: ApplicationBuilderExtensions.InitializeDatabaseAsync

var api = builder.AddDotnetProject("api", "../MyProject.WebApi/MyProject.WebApi.csproj")
    .WithEndpoint("http", e =>
    {
        e.Port = apiPort;
        e.IsProxied = false;
    })
    .WithReference(db)
    .WaitFor(db)
    // @feature file-storage
    .WaitFor(storage)
    // @end
    // @feature auth
    .WithEnvironment("Authentication__Jwt__Key", jwtSecret)
    // @end
    // @feature file-storage
    .WithEnvironment("FileStorage__Endpoint", storage.Resource.PrimaryEndpoint)
    .WithEnvironment("FileStorage__AccessKey", storage.Resource.AccessKey)
    .WithEnvironment("FileStorage__SecretKey", storage.Resource.SecretKey)
    .WithEnvironment("FileStorage__BucketName", "{INIT_PROJECT_SLUG}-files")
    .WithEnvironment("FileStorage__UseSSL", "false");
    // @end
    // @feature !file-storage
    ;
    // @end
// @feature email

// Mailpit only for local development - production uses real SMTP (configured via environment variables)
if (builder.ExecutionContext.IsRunMode)
{
    var mailpit = builder.AddMailPit("mailpit", httpPort: mailpitHttpPort, smtpPort: mailpitSmtpPort);
    api.WaitFor(mailpit)
        .WithEnvironment("Email__Smtp__Host", mailpit.Resource.Host)
        .WithEnvironment("Email__Smtp__Port", () => mailpitSmtpPort.ToString())
        .WithEnvironment("Email__Smtp__UseSsl", "false");
}
// @end
// @feature frontend

// ── Frontend (SvelteKit) ────────────────────────────────────────────────────

var frontend = builder.AddViteApp("frontend", "../../../src/frontend")
    .WithPnpm()
    .WithEndpoint("http", e =>
    {
        e.Port = frontendPort;
        e.IsProxied = false;
    })
    .WithEnvironment("API_URL", "http://127.0.0.1:" + apiPort)
    .WaitFor(api);
// @feature captcha

// Cloudflare's always-pass Turnstile test key, for local runs only, so a fresh clone
// works without src/frontend/.env.local. Process environment wins over .env* files,
// so using a real site key under Aspire requires changing it here.
if (builder.ExecutionContext.IsRunMode)
{
    frontend.WithEnvironment("TURNSTILE_SITE_KEY", "1x00000000000000000000AA");
}
// @end
// @end

builder.Build().Run();
