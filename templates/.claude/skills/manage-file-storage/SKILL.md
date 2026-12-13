<!-- @feature file-storage -->
---
<!-- @feature avatars -->
description: Swap the S3-compatible file storage provider (AWS S3, Cloudflare R2, DigitalOcean Spaces, Backblaze B2) or remove file storage and avatars entirely - RustFS in the AppHost, FileStorage config, avatar upload endpoints and UI.
<!-- @end -->
<!-- @feature !avatars -->
description: Swap the S3-compatible file storage provider (AWS S3, Cloudflare R2, DigitalOcean Spaces, Backblaze B2) or remove file storage entirely - RustFS in the AppHost, FileStorage config.
<!-- @end -->
user-invocable: true
argument-hint: "[swap|remove]"
---

## Swap provider

No code change for most providers: `S3FileStorageService` speaks the standard S3 API. Set the `FileStorage__*` env vars on the API: `Endpoint`, `AccessKey`, `SecretKey`, `BucketName`, `UseSSL=true`, and `Region` (`auto` for R2, the region name for Spaces). Production credentials must never be the defaults. The checklist lives in `docs/before-you-ship.md` (File storage).

Traps in `src/backend/MyProject.Infrastructure/Features/FileStorage/Extensions/ServiceCollectionExtensions.cs`:

- The client always uses `ForcePathStyle = true`, and `Region` maps to `AuthenticationRegion`.
- Checksums are `WHEN_REQUIRED` for broad S3-compatible support. On AWS S3, switch both `RequestChecksumCalculation` and `ResponseChecksumValidation` to `WHEN_SUPPORTED` in code. The `AWS_*_CHECKSUM_*` env vars do not override values set in code.
- The API creates the bucket itself on the first S3 health check or upload (`S3FileStorageService.EnsureBucketExistsAsync`). Pre-create it only when the provider's keys lack CreateBucket permission.

## Remove file storage

**AppHost** (`src/backend/MyProject.AppHost/`): in `Program.cs`, the RustFS `storage` resource, the `storage-*` parameters, `.WaitFor(storage)` and every `FileStorage__*` `WithEnvironment`; the `storage-*` entries under `Parameters` in its `appsettings.json`; the `CommunityToolkit.Aspire.Hosting.RustFs` `PackageReference` in the AppHost csproj and its `PackageVersion`.

**Backend:**
<!-- @feature avatars -->
- `Application/Features/FileStorage/`, `Application/Features/Avatar/` (`IImageProcessingService`), `Infrastructure/Features/FileStorage/`, `Infrastructure/Features/Avatar/`.
<!-- @end -->
<!-- @feature !avatars -->
- `Application/Features/FileStorage/`, `Infrastructure/Features/FileStorage/`.
<!-- @end -->
<!-- @feature avatars -->
- The `AddFileStorageServices` and `AddAvatarServices` calls in `src/backend/MyProject.WebApi/Program.cs`.
<!-- @end -->
<!-- @feature !avatars -->
- The `AddFileStorageServices` call in `src/backend/MyProject.WebApi/Program.cs`.
<!-- @end -->
- The S3 health check in `WebApi/Extensions/HealthCheckExtensions.cs`.
<!-- @feature avatars -->
- The avatar actions in `UsersController` and `Features/Users/Dtos/UploadAvatar/`.
<!-- @end -->
<!-- @feature avatars -->
- `AWSSDK.S3`, `SkiaSharp` and `SkiaSharp.NativeAssets.Linux.NoDependencies`: remove them from `Directory.Packages.props` and from the `PackageReference`s in `MyProject.Infrastructure.csproj`.
<!-- @end -->
<!-- @feature !avatars -->
- `AWSSDK.S3`: remove it from `Directory.Packages.props` and from the `PackageReference`s in `MyProject.Infrastructure.csproj`.
<!-- @end -->
<!-- @feature avatars -->

**`HasAvatar`:** this is a schema change and a breaking API change. It lives on `ApplicationUser` (`Infrastructure/Features/Authentication/Models/ApplicationUser.cs`) and flows through `UserOutput`<!-- @feature admin -->, `AdminUserOutput`<!-- @end -->, `UserResponse`<!-- @feature admin -->, `AdminUserResponse`<!-- @end -->, `UserMapper`<!-- @feature admin -->, `AdminMapper`, `UserService` and `AdminService`<!-- @end --><!-- @feature !admin --> and `UserService`<!-- @end -->.
<!-- @feature frontend -->
- Regenerate the frontend types with /gen-types (`.claude/skills/gen-types/SKILL.md`) and note the change in the commit body.
<!-- @end -->
<!-- @feature !frontend -->
- Note the change in the commit body.
<!-- @end -->
- Migration: see /new-entity (`.claude/skills/new-entity/SKILL.md`). The template adds none and lists the change under Heads-up; a derived project adds one.
<!-- @feature audit -->

<!-- @feature frontend -->
**Audit:** remove `AuditActions.AvatarUpload` and `AvatarRemove`, their cases in `src/frontend/src/lib/utils/audit.ts`, and the `audit_action_avatar*` keys in every locale.
<!-- @end -->
<!-- @feature !frontend -->
**Audit:** remove `AuditActions.AvatarUpload` and `AvatarRemove`.
<!-- @end -->

<!-- @end -->
<!-- @end -->
<!-- @feature avatars -->
<!-- @feature frontend -->
**Frontend:**
- In `$lib/components/profile/`: `AvatarDialog`, `AvatarSelectStep`, `AvatarCropStep` and their exports in the `index.ts` barrel.
- The avatar image in `ProfileHeader.svelte` and `$lib/components/layout/UserNav.svelte`.
- `$lib/utils/crop.ts`, `crop.test.ts` and the `crop` export in `$lib/utils/index.ts`.
- `src/frontend/src/messages/{en,cs}/avatars.json`, and the avatar mentions in `dashboard.json`.

<!-- @end -->
<!-- @end -->
<!-- @feature avatars -->
**Tests:** `UsersControllerTests`, `ImageProcessingServiceTests`, `FileStorageOptionsValidationTests`, the `HasAvatar` fields in `ResponseContracts`<!-- @feature admin -->, `AdminMapperPiiTests`, `UserServiceTests` and `AdminServiceTests`<!-- @end --><!-- @feature !admin --> and `UserServiceTests`<!-- @end -->.
<!-- @end -->
<!-- @feature auth+!avatars -->
**Tests:** `FileStorageOptionsValidationTests`.
<!-- @end -->

**Config and docs:**
- The `FileStorage` section in every `appsettings*.json`.
- `docs/before-you-ship.md` (File storage), `docs/features.md`, `docs/development.md` (RustFS mentions) and the `+5`/`+6` rows of the port table in `docs/troubleshooting.md`.
- The resource list of the `MyProject.AppHost/Program.cs` entry in FILEMAP.md Singleton Files.
<!-- @end -->
