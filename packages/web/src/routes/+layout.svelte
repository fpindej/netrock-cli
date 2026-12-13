<script lang="ts">
	import '../app.css';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { stats } from 'virtual:stats';
	import { setUrlWriter } from '#lib/urlState.ts';
	import LiveAnnouncer from '#lib/components/shell/LiveAnnouncer.svelte';
	import SiteFooter from '#lib/components/shell/SiteFooter.svelte';
	import SiteHeader from '#lib/components/shell/SiteHeader.svelte';
	import SkipLinks from '#lib/components/shell/SkipLinks.svelte';

	interface Props {
		children: import('svelte').Snippet;
	}

	let { children }: Props = $props();

	const pathname = $derived(page.url.pathname);
	const skipLinks = $derived(
		pathname === '/'
			? [
					{ href: '#configure', label: 'Skip to generator' },
					{ href: '#download', label: 'Skip to download' }
				]
			: [{ href: '#main', label: 'Skip to content' }]
	);

	// Generator state goes into the address bar as a shallow replace, so the router stays in sync
	setUrlWriter((url) => {
		goto(url, { shallow: true, replace: true }).catch(() =>
			history.replaceState(history.state, '', url)
		);
	});
</script>

<SkipLinks links={skipLinks} />
<SiteHeader {pathname} siteVersion={stats.siteVersion} netrockVersion={stats.netrockVersion} />
<main id="main" tabindex="-1" class="outline-none">
	{@render children()}
</main>
<SiteFooter />
<LiveAnnouncer />
