import { registerManifest } from '../features/manifest.js';

/** Registers the admin feature manifest - admin panel with user management, roles, and permissions. */
export function registerAdminManifest(): void {
	registerManifest({
		featureId: 'admin',
		files: [
			// Frontend i18n
			{ path: 'src/frontend/src/messages/en/admin.json', templated: false },
			{ path: 'src/frontend/src/messages/cs/admin.json', templated: false },

			// Application - DTOs
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/AdminRoleOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/AdminUserListOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/AdminUserOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/AssignRoleInput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/CreateRoleInput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/CreateUserInput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/PermissionGroupOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RoleDetailOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/SetRolePermissionsInput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/UpdateRoleInput.cs',
				templated: false
			},

			// Application - Interfaces
			{
				path: 'src/backend/MyProject.Application/Features/Admin/IAdminService.cs',
				templated: true
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/IRoleManagementService.cs',
				templated: false
			},

			// Infrastructure
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Admin/Extensions/ServiceCollectionExtensions.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Admin/Services/AdminService.cs',
				templated: true
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Admin/Services/RoleManagementService.cs',
				templated: true
			},

			// WebApi - Controller and mappers
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/AdminController.cs',
				templated: true
			},
			{ path: 'src/backend/MyProject.WebApi/Features/Admin/AdminMapper.cs', templated: false },

			// WebApi - Admin DTOs
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/AdminRoleResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/AdminUserResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/AssignRole/AssignRoleRequest.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/AssignRole/AssignRoleRequestValidator.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/CreateRole/CreateRoleRequest.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/CreateRole/CreateRoleRequestValidator.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/CreateUser/CreateUserRequest.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/CreateUser/CreateUserRequestValidator.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/DisableTwoFactor/DisableTwoFactorRequest.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/DisableTwoFactor/DisableTwoFactorRequestValidator.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/ListUsers/ListUsersRequest.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/ListUsers/ListUsersRequestValidator.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/ListUsers/ListUsersResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/PermissionGroupResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/RoleDetailResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/SetPermissions/SetPermissionsRequest.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/SetPermissions/SetPermissionsRequestValidator.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/UpdateRole/UpdateRoleRequest.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/UpdateRole/UpdateRoleRequestValidator.cs',
				templated: false
			},

			// Tests
			{
				path: 'src/backend/tests/MyProject.Api.Tests/Features/Admin/AdminMapperPiiTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Api.Tests/Controllers/AdminControllerTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Api.Tests/Controllers/AdminControllerDisableTwoFactorTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Api.Tests/Validators/AdminValidatorTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Api.Tests/Validators/DisableTwoFactorRequestValidatorTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/AdminServiceTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/AdminServiceDisableTwoFactorTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/RoleManagementServiceTests.cs',
				templated: true
			},

			// Application - role ladder, placement and assignment DTOs
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/AssignableRoleOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/AssignedRoleOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/CallerRoleAuthorityOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RankRangeOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RoleAssignmentLockReason.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RoleLockReason.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RolePlacement.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RolePlacementLockReason.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RolePlacementOptionOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RolePlacementsOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RolePositionOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/RoleReferenceOutput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/SetRolePositionInput.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/UserHierarchyRelation.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Application/Features/Admin/Dtos/UserRoleAssignmentOutput.cs',
				templated: false
			},

			// Infrastructure - role catalog, placement and assignment authority
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Admin/Extensions/AdminUserQueryExtensions.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Admin/Extensions/RoleManagerExtensions.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Admin/Services/PermissionEscalationGuard.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Admin/Services/RoleCatalogReader.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Features/Admin/Services/UserAssignmentAuthority.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Identity/Services/RoleManageAuthority.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.Infrastructure/Identity/Services/RolePlacementCalculator.cs',
				templated: false
			},

			// WebApi - role ladder, placement and assignment DTOs
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/AssignableRoleResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/AssignedRoleResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/CallerRoleAuthorityResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/RankRangeResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/RolePlacementOptionResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/RolePlacementsResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/RolePositionResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/RoleReferenceResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/UserRoleAssignmentResponse.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/SetRolePosition/SetRolePositionRequest.cs',
				templated: false
			},
			{
				path: 'src/backend/MyProject.WebApi/Features/Admin/Dtos/SetRolePosition/SetRolePositionRequestValidator.cs',
				templated: false
			},

			// Tests - role management
			{
				path: 'src/backend/tests/MyProject.Api.Tests/OpenApi/OpenApiSpecTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Architecture.Tests/AdminUserListTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Extensions/AdminUserQueryExtensionsTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/AssignRoleReRankRaceTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/RoleAuthorityParityTests.cs',
				templated: true
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/RolePlacementCalculatorTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/RolePlacementParityTests.cs',
				templated: false
			},
			{
				path: 'src/backend/tests/MyProject.Component.Tests/Services/RolePlacementServiceTests.cs',
				templated: true
			},

			// Docs
			{ path: 'docs/multitenancy.md', templated: true },

			// Frontend - role ladder, placement and assignment
			{ path: 'src/frontend/src/lib/components/admin/AssignRoleOptions.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/AssignRoleSelect.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/CurrentRoleRow.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/NoAuthorityLevel.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RankRelationBanner.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RankRulesPanel.svelte', templated: false },
			{
				path: 'src/frontend/src/lib/components/admin/RoleAuthorityBanner.svelte',
				templated: false
			},
			{ path: 'src/frontend/src/lib/components/admin/RoleDropGap.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RoleDropZone.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RoleLadder.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RoleLadderItem.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RoleLadderLevel.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RoleLadderRow.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RoleLadderSection.svelte', templated: false },
			{
				path: 'src/frontend/src/lib/components/admin/RolePlacementDialog.svelte',
				templated: false
			},
			{
				path: 'src/frontend/src/lib/components/admin/RolePlacementPicker.svelte',
				templated: false
			},
			{ path: 'src/frontend/src/lib/components/admin/RolePositionCard.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/RoleScopeBoundary.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/YouAreHereMarker.svelte', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/role-detail.test.ts', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/role-drag.test.ts', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/role-drag.ts', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/role-errors.ts', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/role-ladder.test.ts', templated: false },
			{
				path: 'src/frontend/src/lib/components/admin/role-placement-dialog.test.ts',
				templated: false
			},
			{ path: 'src/frontend/src/lib/components/admin/role-placement.test.ts', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/role-placement.ts', templated: false },
			{
				path: 'src/frontend/src/lib/components/admin/test-fixtures/OpenAssignRoleOptions.svelte',
				templated: false
			},
			{ path: 'src/frontend/src/lib/components/admin/touch-targets.test.ts', templated: false },
			{ path: 'src/frontend/src/lib/components/admin/user-detail.test.ts', templated: true },
			{ path: 'src/frontend/src/lib/components/layout/admin-nav.ts', templated: true },
			{ path: 'src/frontend/src/lib/utils/role-assignment.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-assignment.test.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-drag.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-drag.test.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-ladder.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-ladder.test.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-placement.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-placement.test.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-position.ts', templated: false },
			{ path: 'src/frontend/src/lib/utils/role-position.test.ts', templated: false },
			{ path: 'src/frontend/src/messages/plurals.test.ts', templated: false },
			{
				path: 'src/frontend/src/routes/(app)/admin/roles/[id]/page.server.test.ts',
				templated: false
			},
			{ path: 'src/frontend/src/routes/(app)/admin/roles/page.server.test.ts', templated: false },
			{ path: 'src/frontend/src/routes/(app)/admin/roles/page.svelte.test.ts', templated: false },
			{
				path: 'src/frontend/src/routes/(app)/admin/users/[id]/page.server.test.ts',
				templated: false
			},
			{
				path: 'src/frontend/src/routes/(app)/admin/users/[id]/page.svelte.test.ts',
				templated: false
			},
			{ path: 'src/frontend/src/routes/(app)/admin/users/page.svelte.test.ts', templated: false }
		]
	});
}
