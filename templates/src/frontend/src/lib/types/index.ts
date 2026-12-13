// @feature auth
import type { components } from '$lib/api/v1';

/**
 * Shared type aliases for commonly used API types.
 * Centralizes type definitions to avoid repetition across components.
 */
// @end
// @feature !auth
// @feature audit
import type { components } from '$lib/api/v1';

/**
 * Shared type aliases for commonly used API types.
 * Centralizes type definitions to avoid repetition across components.
 */
// @end
// @feature !audit
// @feature jobs
import type { components } from '$lib/api/v1';

/**
 * Shared type aliases for commonly used API types.
 * Centralizes type definitions to avoid repetition across components.
 */
// @end
// @end
// @end
// @feature auth
export type User = components['schemas']['UserResponse'];
// @end
// @feature admin
export type AdminUser = components['schemas']['AdminUserResponse'];
export type AdminRole = components['schemas']['AdminRoleResponse'];
export type RoleScope = components['schemas']['RoleScope'];
export type RoleLockReason = components['schemas']['RoleLockReason'];
export type CallerRoleAuthority = components['schemas']['CallerRoleAuthorityResponse'];
export type RolePlacementOption = components['schemas']['RolePlacementOptionResponse'];
export type RolePlacementLockReason = components['schemas']['RolePlacementLockReason'];
export type UserRoleAssignment = components['schemas']['UserRoleAssignmentResponse'];
export type UserHierarchyRelation = components['schemas']['UserHierarchyRelation'];
export type AssignedRole = components['schemas']['AssignedRoleResponse'];
export type AssignableRole = components['schemas']['AssignableRoleResponse'];
export type RoleAssignmentLockReason = components['schemas']['RoleAssignmentLockReason'];
export type CreateRoleRequest = components['schemas']['CreateRoleRequest'];
export type UpdateRoleRequest = components['schemas']['UpdateRoleRequest'];
export type PermissionGroup = components['schemas']['PermissionGroupResponse'];
// @end
// @feature audit
export type AuditEvent = components['schemas']['AuditEventResponse'];
// @end
// @feature jobs
export type Job = components['schemas']['RecurringJobResponse'];
export type JobDetail = components['schemas']['RecurringJobDetailResponse'];
export type JobExecution = components['schemas']['JobExecutionResponse'];
// @end
// @feature oauth
export type OAuthProviderConfig = components['schemas']['OAuthProviderConfigResponse'];
// @end
