<script lang="ts">
	import { SidebarTrigger } from '$lib/components/ui/sidebar';
	import { Separator } from '$lib/components/ui/separator';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { breadcrumbState } from '$lib/state/breadcrumb.svelte';
	// @feature admin
	import { adminRoutes, routes } from '$lib/config';
	// @end
	// @feature !admin
	import { routes } from '$lib/config';
	// @end
	import * as m from '$lib/paraglide/messages';

	const segmentLabels: Record<string, () => string> = {
		// @feature auth
		dashboard: m.nav_dashboard,
		// @end
		// @feature !auth
		dashboard: m.nav_dashboard
		// @end
		// @feature auth
		profile: m.nav_profile,
		// @feature admin
		settings: m.nav_settings,
		// @end
		// @feature !admin
		settings: m.nav_settings
		// @end
		// @end
		// @feature admin
		users: m.nav_adminUsers,
		// @feature jobs
		roles: m.nav_adminRoles,
		// @end
		// @feature !jobs
		// @feature oauth
		roles: m.nav_adminRoles,
		// @end
		// @feature !oauth
		roles: m.nav_adminRoles
		// @end
		// @end
		// @feature jobs
		// @feature oauth
		jobs: m.nav_adminJobs,
		// @end
		// @feature !oauth
		jobs: m.nav_adminJobs
		// @end
		// @end
		// @feature oauth
		'oauth-providers': m.nav_adminOAuthProviders
		// @end
		// @end
	};

	const segmentHrefs: Record<string, string> = {
		// @feature auth
		dashboard: resolve(routes.dashboard),
		// @end
		// @feature !auth
		dashboard: resolve(routes.dashboard)
		// @end
		// @feature auth
		profile: resolve(routes.profile),
		// @feature admin
		settings: resolve(routes.settings),
		// @end
		// @feature !admin
		settings: resolve(routes.settings)
		// @end
		// @end
		// @feature admin
		users: resolve(adminRoutes.users.path),
		// @feature jobs
		roles: resolve(adminRoutes.roles.path),
		// @end
		// @feature !jobs
		// @feature oauth
		roles: resolve(adminRoutes.roles.path),
		// @end
		// @feature !oauth
		roles: resolve(adminRoutes.roles.path)
		// @end
		// @end
		// @feature jobs
		// @feature oauth
		jobs: resolve(adminRoutes.jobs.path),
		// @end
		// @feature !oauth
		jobs: resolve(adminRoutes.jobs.path)
		// @end
		// @end
		// @feature oauth
		'oauth-providers': resolve(adminRoutes.oauthProviders.path)
		// @end
		// @end
	};

	interface Crumb {
		label: string;
		href?: string;
	}

	let isDetailPage = $derived.by(() => {
		const segments = page.url.pathname.split('/').filter(Boolean);
		const meaningful = segments.filter((s) => s !== 'admin');
		return meaningful.length > 1;
	});

	let crumbs = $derived.by((): Crumb[] => {
		const pathname = page.url.pathname;
		const segments = pathname.split('/').filter(Boolean);

		// Filter out "admin" - it's not a navigable page
		const meaningful = segments.filter((s) => s !== 'admin');

		const result: Crumb[] = [];
		for (let i = 0; i < meaningful.length; i++) {
			const segment = meaningful[i];
			if (!segment) continue;
			const isLast = i === meaningful.length - 1;
			const labelFn = segmentLabels[segment];

			if (labelFn) {
				if (isLast) {
					result.push({ label: labelFn() });
				} else {
					result.push({ label: labelFn(), href: segmentHrefs[segment] });
				}
			} else if (isLast && breadcrumbState.dynamicLabel) {
				result.push({ label: breadcrumbState.dynamicLabel });
			} else if (isLast) {
				result.push({ label: segment });
			}
		}

		return result;
	});
</script>

<header
	class={isDetailPage
		? 'flex h-10 shrink-0 items-center gap-2 border-b bg-background px-4 md:h-12'
		: 'hidden h-12 shrink-0 items-center gap-2 border-b bg-background px-4 md:flex'}
>
	<SidebarTrigger class="hidden size-7 md:inline-flex pointer-coarse:size-11" />
	<Separator orientation="vertical" class="hidden h-4 md:block" />
	{#key page.url.pathname}
		<Breadcrumb.Root class="motion-safe:duration-200 motion-safe:animate-in motion-safe:fade-in">
			<Breadcrumb.List>
				{#each crumbs as crumb, i (crumb.href ?? crumb.label)}
					<Breadcrumb.Item>
						{#if crumb.href}
							<Breadcrumb.Link href={crumb.href}>{crumb.label}</Breadcrumb.Link>
						{:else}
							<Breadcrumb.Page>{crumb.label}</Breadcrumb.Page>
						{/if}
					</Breadcrumb.Item>
					{#if i < crumbs.length - 1}
						<Breadcrumb.Separator />
					{/if}
				{/each}
			</Breadcrumb.List>
		</Breadcrumb.Root>
	{/key}
</header>
