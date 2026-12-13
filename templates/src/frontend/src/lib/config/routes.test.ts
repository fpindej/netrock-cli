// @feature admin
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { User } from '$lib/types';
import { Permissions } from '$lib/utils/permissions';
import { adminRoutes, getAdminSectionLanding, getAdminSections, type AdminSection } from './routes';

/** Creates a minimal User object holding the given permissions. */
function makeUser(permissions: string[]): User {
	return {
		id: '00000000-0000-0000-0000-000000000001',
		username: 'test@example.com',
		email: 'test@example.com',
		roles: [],
		permissions
	};
}

/**
 * Every permission the frontend knows, as `/users/me` lists them for the platform operator role
 * (Superuser).
 */
const ALL_PERMISSIONS = Object.values(Permissions).flatMap((group) => Object.values(group));

/** The default permissions of the built-in Admin role (`AppRoles.Definitions`). */
const ADMIN_DEFAULT_PERMISSIONS = [
	Permissions.Users.View,
	Permissions.Users.Manage,
	Permissions.Users.AssignRoles,
	Permissions.Roles.View
];

/**
 * Maps each permission value in the backend `AppPermissions.cs` to the scope its nested class
 * declares with `[PermissionScope(RoleScope.X)]`. A class body holds only constants and doc
 * comments, so it ends at its first closing brace, and the outer class's own constants
 * (`ClaimType`, `Wildcard`) are never read.
 */
function parsePermissionScopes(source: string): Map<string, string> {
	const scopes = new Map<string, string>();
	const classes = source.matchAll(
		/\[PermissionScope\(RoleScope\.(\w+)\)\]\s*public static class \w+\s*\{([^}]*)\}/g
	);
	// Every group takes part in a match: the defaults only satisfy noUncheckedIndexedAccess
	for (const [, scope = '', body = ''] of classes) {
		for (const [, value = ''] of body.matchAll(/public const string \w+ = "([^"]+)";/g)) {
			scopes.set(value, scope);
		}
	}
	return scopes;
}

/**
 * The scope the backend declares for each permission value, so that an admin page is listed under
 * the scope of the permission that guards it. The `frontend` paths filter in
 * `.github/workflows/ci.yml` also matches `AppPermissions.cs`, so a backend-only change to it runs
 * these tests. Renaming the project must rename this path and that filter along with the directory.
 */
const BACKEND_PERMISSION_SCOPES = parsePermissionScopes(
	readFileSync(
		new URL(
			'../../../../backend/MyProject.Application/Identity/Constants/AppPermissions.cs',
			import.meta.url
		),
		'utf8'
	)
);

describe('adminRoutes scopes', () => {
	it('lists users and roles under Administration and jobs and OAuth providers under Platform', () => {
		expect(adminRoutes.users.scope).toBe('Tenant');
		expect(adminRoutes.roles.scope).toBe('Tenant');
		// @feature jobs
		expect(adminRoutes.jobs.scope).toBe('Platform');
		// @end
		// @feature oauth
		expect(adminRoutes.oauthProviders.scope).toBe('Platform');
		// @end
	});

	it('finds the backend scope of every permission the frontend knows', () => {
		// Guards the parser: a class or constant it misses would leave a page below without a scope
		expect(
			ALL_PERMISSIONS.filter((permission) => !BACKEND_PERMISSION_SCOPES.has(permission))
		).toEqual([]);
		expect(BACKEND_PERMISSION_SCOPES.get(Permissions.Users.View)).toBe('Tenant');
		// @feature jobs
		expect(BACKEND_PERMISSION_SCOPES.get(Permissions.Jobs.View)).toBe('Platform');
		// @end
		expect(BACKEND_PERMISSION_SCOPES.has('*')).toBe(false);
	});

	it.each(Object.entries(adminRoutes))(
		'lists the %s page under the scope the backend declares for its permission',
		(_page, route) => {
			const backendScope = BACKEND_PERMISSION_SCOPES.get(route.permission);
			expect(
				backendScope,
				`no [PermissionScope] class in AppPermissions.cs declares "${route.permission}"`
			).toBeDefined();
			expect(route.scope).toBe(backendScope);
		}
	);
});

describe('getAdminSections', () => {
	// @feature jobs
	// @feature oauth
	it('shows a user with every permission both sections, Administration first', () => {
		const expected: AdminSection[] = [
			{ scope: 'Tenant', pages: ['users', 'roles'] },
			{ scope: 'Platform', pages: ['jobs', 'oauthProviders'] }
		];
		expect(getAdminSections(makeUser(ALL_PERMISSIONS))).toEqual(expected);
	});
	// @end
	// @feature !oauth
	it('shows a user with every permission both sections, Administration first', () => {
		const expected: AdminSection[] = [
			{ scope: 'Tenant', pages: ['users', 'roles'] },
			{ scope: 'Platform', pages: ['jobs'] }
		];
		expect(getAdminSections(makeUser(ALL_PERMISSIONS))).toEqual(expected);
	});
	// @end
	// @end
	// @feature !jobs
	// @feature oauth
	it('shows a user with every permission both sections, Administration first', () => {
		const expected: AdminSection[] = [
			{ scope: 'Tenant', pages: ['users', 'roles'] },
			{ scope: 'Platform', pages: ['oauthProviders'] }
		];
		expect(getAdminSections(makeUser(ALL_PERMISSIONS))).toEqual(expected);
	});
	// @end
	// @feature !oauth
	it('shows a user with every permission only the Administration section', () => {
		const expected: AdminSection[] = [{ scope: 'Tenant', pages: ['users', 'roles'] }];
		expect(getAdminSections(makeUser(ALL_PERMISSIONS))).toEqual(expected);
	});
	// @end
	// @end

	it('lists every registry page exactly once, in the section its scope names', () => {
		const sections = getAdminSections(makeUser(ALL_PERMISSIONS));

		const listed = sections.flatMap((section) => section.pages);
		expect(listed).toHaveLength(Object.keys(adminRoutes).length);
		expect(new Set(listed).size).toBe(listed.length);
		for (const section of sections) {
			for (const page of section.pages) {
				expect(adminRoutes[page].scope).toBe(section.scope);
			}
		}
	});

	it('shows the Admin role defaults only the Administration section', () => {
		const expected: AdminSection[] = [{ scope: 'Tenant', pages: ['users', 'roles'] }];
		expect(getAdminSections(makeUser(ADMIN_DEFAULT_PERMISSIONS))).toEqual(expected);
	});
	// @feature jobs
	// @feature oauth

	it('shows a user with only platform permissions only the Platform section', () => {
		const expected: AdminSection[] = [{ scope: 'Platform', pages: ['jobs', 'oauthProviders'] }];
		const user = makeUser([Permissions.Jobs.View, Permissions.OAuthProviders.View]);
		expect(getAdminSections(user)).toEqual(expected);
	});
	// @end
	// @feature !oauth

	it('shows a user with only platform permissions only the Platform section', () => {
		const expected: AdminSection[] = [{ scope: 'Platform', pages: ['jobs'] }];
		const user = makeUser([Permissions.Jobs.View]);
		expect(getAdminSections(user)).toEqual(expected);
	});
	// @end
	// @end
	// @feature !jobs
	// @feature oauth

	it('shows a user with only platform permissions only the Platform section', () => {
		const expected: AdminSection[] = [{ scope: 'Platform', pages: ['oauthProviders'] }];
		const user = makeUser([Permissions.OAuthProviders.View]);
		expect(getAdminSections(user)).toEqual(expected);
	});
	// @end
	// @end

	// @feature oauth
	it('lists only the pages the user may open within a section', () => {
		const expected: AdminSection[] = [
			{ scope: 'Tenant', pages: ['roles'] },
			{ scope: 'Platform', pages: ['oauthProviders'] }
		];
		const user = makeUser([Permissions.Roles.View, Permissions.OAuthProviders.View]);
		expect(getAdminSections(user)).toEqual(expected);
	});
	// @end
	// @feature !oauth
	it('lists only the pages the user may open within a section', () => {
		const expected: AdminSection[] = [{ scope: 'Tenant', pages: ['roles'] }];
		const user = makeUser([Permissions.Roles.View]);
		expect(getAdminSections(user)).toEqual(expected);
	});
	// @end
	// @feature jobs

	it('keeps the section order when only later pages are visible', () => {
		const user = makeUser([Permissions.Jobs.View, Permissions.Roles.View]);
		expect(getAdminSections(user).map((section) => section.scope)).toEqual(['Tenant', 'Platform']);
	});
	// @end
	// @feature !jobs
	// @feature oauth

	it('keeps the section order when only later pages are visible', () => {
		const user = makeUser([Permissions.OAuthProviders.View, Permissions.Roles.View]);
		expect(getAdminSections(user).map((section) => section.scope)).toEqual(['Tenant', 'Platform']);
	});
	// @end
	// @end

	it('gates each page on its view permission, not on manage permissions', () => {
		// @feature jobs
		// @feature oauth
		const user = makeUser([
			Permissions.Users.Manage,
			Permissions.Roles.Manage,
			Permissions.Jobs.Manage,
			Permissions.OAuthProviders.Manage
		]);
		// @end
		// @feature !oauth
		const user = makeUser([
			Permissions.Users.Manage,
			Permissions.Roles.Manage,
			Permissions.Jobs.Manage
		]);
		// @end
		// @end
		// @feature !jobs
		// @feature oauth
		const user = makeUser([
			Permissions.Users.Manage,
			Permissions.Roles.Manage,
			Permissions.OAuthProviders.Manage
		]);
		// @end
		// @feature !oauth
		const user = makeUser([Permissions.Users.Manage, Permissions.Roles.Manage]);
		// @end
		// @end
		expect(getAdminSections(user)).toEqual([]);
	});

	it('returns no section for a user without admin permissions', () => {
		expect(getAdminSections(makeUser([]))).toEqual([]);
	});

	it('returns no section for a literal * permission', () => {
		expect(getAdminSections(makeUser(['*']))).toEqual([]);
	});

	it('returns no section without a user', () => {
		expect(getAdminSections(null)).toEqual([]);
		expect(getAdminSections(undefined)).toEqual([]);
	});
});

describe('getAdminSectionLanding', () => {
	it('opens the first page of each section for a user with every permission', () => {
		const user = makeUser(ALL_PERMISSIONS);
		expect(getAdminSectionLanding(user, 'Tenant')).toBe('users');
		// @feature jobs
		expect(getAdminSectionLanding(user, 'Platform')).toBe('jobs');
		// @end
		// @feature !jobs
		// @feature oauth
		expect(getAdminSectionLanding(user, 'Platform')).toBe('oauthProviders');
		// @end
		// @feature !oauth
		expect(getAdminSectionLanding(user, 'Platform')).toBeUndefined();
		// @end
		// @end
	});

	it('skips pages the user may not open', () => {
		// @feature oauth
		const user = makeUser([Permissions.Roles.View, Permissions.OAuthProviders.View]);
		expect(getAdminSectionLanding(user, 'Tenant')).toBe('roles');
		expect(getAdminSectionLanding(user, 'Platform')).toBe('oauthProviders');
		// @end
		// @feature !oauth
		const user = makeUser([Permissions.Roles.View]);
		expect(getAdminSectionLanding(user, 'Tenant')).toBe('roles');
		expect(getAdminSectionLanding(user, 'Platform')).toBeUndefined();
		// @end
	});

	it('links the Admin role defaults to Administration only', () => {
		const user = makeUser(ADMIN_DEFAULT_PERMISSIONS);
		expect(getAdminSectionLanding(user, 'Tenant')).toBe('users');
		expect(getAdminSectionLanding(user, 'Platform')).toBeUndefined();
	});
	// @feature jobs

	it('links a user with only platform permissions to Platform only', () => {
		const user = makeUser([Permissions.Jobs.View]);
		expect(getAdminSectionLanding(user, 'Tenant')).toBeUndefined();
		expect(getAdminSectionLanding(user, 'Platform')).toBe('jobs');
	});
	// @end
	// @feature !jobs
	// @feature oauth

	it('links a user with only platform permissions to Platform only', () => {
		const user = makeUser([Permissions.OAuthProviders.View]);
		expect(getAdminSectionLanding(user, 'Tenant')).toBeUndefined();
		expect(getAdminSectionLanding(user, 'Platform')).toBe('oauthProviders');
	});
	// @end
	// @end

	it('agrees with the section the sidebar shows', () => {
		// @feature oauth
		const user = makeUser([Permissions.Users.View, Permissions.OAuthProviders.View]);
		// @end
		// @feature !oauth
		const user = makeUser([Permissions.Users.View]);
		// @end
		for (const section of getAdminSections(user)) {
			expect(getAdminSectionLanding(user, section.scope)).toBe(section.pages[0]);
		}
	});

	it('links no section without a user or admin permissions', () => {
		for (const user of [null, undefined, makeUser([]), makeUser(['*'])]) {
			expect(getAdminSectionLanding(user, 'Tenant')).toBeUndefined();
			expect(getAdminSectionLanding(user, 'Platform')).toBeUndefined();
		}
	});
});
// @end
