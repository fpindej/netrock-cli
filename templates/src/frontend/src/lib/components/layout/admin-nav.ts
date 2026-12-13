// @feature jobs
// @feature oauth
import { Clock, KeyRound, Shield, Users, type LucideIcon } from '@lucide/svelte';
// @end
// @feature !oauth
import { Clock, Shield, Users, type LucideIcon } from '@lucide/svelte';
// @end
// @end
// @feature !jobs
// @feature oauth
import { KeyRound, Shield, Users, type LucideIcon } from '@lucide/svelte';
// @end
// @feature !oauth
import { Shield, Users, type LucideIcon } from '@lucide/svelte';
// @end
// @end
import type { AdminRouteKey } from '$lib/config';
import * as m from '$lib/paraglide/messages';

/** How an admin page is shown in the sidebar and the command palette. */
interface AdminPageNav {
	label: () => string;
	icon: LucideIcon;
}

/**
 * Label and icon of every admin page, shared by the sidebar and the command palette so both list
 * the same entries. Keyed by the `adminRoutes` registry: a page added there fails the type check
 * until it has an entry here.
 */
export const adminPageNav: Record<AdminRouteKey, AdminPageNav> = {
	users: { label: m.nav_adminUsers, icon: Users },
	// @feature jobs
	roles: { label: m.nav_adminRoles, icon: Shield },
	// @end
	// @feature !jobs
	// @feature oauth
	roles: { label: m.nav_adminRoles, icon: Shield },
	// @end
	// @feature !oauth
	roles: { label: m.nav_adminRoles, icon: Shield }
	// @end
	// @end
	// @feature jobs
	// @feature oauth
	jobs: { label: m.nav_adminJobs, icon: Clock },
	// @end
	// @feature !oauth
	jobs: { label: m.nav_adminJobs, icon: Clock }
	// @end
	// @end
	// @feature oauth
	oauthProviders: { label: m.nav_adminOAuthProviders, icon: KeyRound }
	// @end
};
