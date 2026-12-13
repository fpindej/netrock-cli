<script lang="ts">
	import '../styles/index.css';
	import 'flag-icons/css/flag-icons.min.css';
	import { onMount } from 'svelte';
	import { initTheme } from '$lib/state/theme.svelte';
	import * as m from '$lib/paraglide/messages';
	// @feature auth
	import { Toaster, toast } from '$lib/components/ui/sonner';
	// @end
	// @feature !auth
	import { Toaster } from '$lib/components/ui/sonner';
	// @end
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { globalShortcuts } from '$lib/state/shortcuts.svelte';
	// @feature auth
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { routes } from '$lib/config';
	import { logout, createAuthMiddleware } from '$lib/auth';
	import { initBrowserAuth } from '$lib/api';
	// @end
	import { initBackendMonitor } from '$lib/api/backend-monitor';
	import { ShortcutsHelp } from '$lib/components/layout';
	// @feature auth
	import { registerFormDraft } from '$lib/components/auth';
	// @end
	import { initHealthCheck } from '$lib/state';
	// @feature auth
	import { removeLegacyFormDrafts } from '$lib/utils';
	// @end
	import { page } from '$app/state';

	let { children } = $props();

	let canonicalUrl = $derived(page.url.origin + page.url.pathname);

	onMount(() => {
		// @feature auth
		// Older releases kept the registration draft (with email and phone) in localStorage
		// with no expiry. Remove it on every app start, not only when /register is opened.
		removeLegacyFormDrafts(['register-form-draft']);
		// Loading the names-only registration draft removes it if its TTL has passed, or
		// schedules its removal, so it never outlives the TTL on pages other than /register.
		registerFormDraft.load();
		// @end
		initBackendMonitor();
		// @feature auth
		initBrowserAuth(
			createAuthMiddleware(fetch, '', async () => {
				toast.error(m.auth_sessionExpired_title(), {
					description: m.auth_sessionExpired_description()
				});
				await invalidateAll();
				await goto(resolve(routes.login));
			})
		);
		// @end
		const cleanupTheme = initTheme();
		const cleanupHealth = initHealthCheck();
		return () => {
			cleanupTheme?.();
			cleanupHealth?.();
		};
	});
	// @feature auth

	async function handleSettings() {
		await goto(resolve(routes.settings));
	}
	// @end
</script>

<!-- @feature auth -->
<svelte:window
	use:globalShortcuts={{
		settings: handleSettings,
		logout: logout
	}}
/>
<!-- @end -->
<!-- @feature !auth -->
<svelte:window use:globalShortcuts />
<!-- @end -->

<ShortcutsHelp />

<svelte:head>
	<title>{m.app_name()}</title>
	<meta name="description" content={m.meta_description()} />
	<link rel="canonical" href={canonicalUrl} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={m.app_name()} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:title" content={m.app_name()} />
	<meta property="og:description" content={m.meta_description()} />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={m.app_name()} />
	<meta name="twitter:description" content={m.meta_description()} />
</svelte:head>

<Tooltip.Provider>
	<Toaster />
	{@render children()}
</Tooltip.Provider>
