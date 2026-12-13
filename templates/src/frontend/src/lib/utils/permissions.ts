// @feature auth
/**
 * Client-side permission utilities.
 * Mirrors backend AppPermissions constants.
 */

import type { User } from '$lib/types';

// @feature admin
export const Permissions = {
	Users: {
		View: 'users.view',
		ViewPii: 'users.view_pii',
		Manage: 'users.manage',
		AssignRoles: 'users.assign_roles',
		ManageTwoFactor: 'users.manage_2fa'
	},
	// @feature jobs
	Roles: {
		View: 'roles.view',
		Manage: 'roles.manage'
	},
	// @end
	// @feature !jobs
	// @feature oauth
	Roles: {
		View: 'roles.view',
		Manage: 'roles.manage'
	},
	// @end
	// @feature !oauth
	Roles: {
		View: 'roles.view',
		Manage: 'roles.manage'
	}
	// @end
	// @end
	// @feature jobs
	// @feature oauth
	Jobs: {
		View: 'jobs.view',
		Manage: 'jobs.manage'
	},
	// @end
	// @feature !oauth
	Jobs: {
		View: 'jobs.view',
		Manage: 'jobs.manage'
	}
	// @end
	// @end
	// @feature oauth
	OAuthProviders: {
		View: 'oauth_providers.view',
		Manage: 'oauth_providers.manage'
	}
	// @end
} as const;

// @end
/**
 * Returns true if the user has a specific permission. An exact match: `/users/me` lists every
 * permission a user holds, including each one the platform operator role implies (the Platform role
 * that grants every permission, today Superuser).
 */
export function hasPermission(user: User | null | undefined, permission: string): boolean {
	const permissions = user?.permissions ?? [];
	return permissions.includes(permission);
}

/** Returns true if the user has at least one of the given permissions. */
export function hasAnyPermission(user: User | null | undefined, permissions: string[]): boolean {
	return permissions.some((p) => hasPermission(user, p));
}
// @end
