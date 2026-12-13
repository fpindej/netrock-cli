<script lang="ts">
	import {
		FEED_PATH,
		FEED_TITLE,
		OG_IMAGE,
		OG_IMAGE_ALT,
		SITE_NAME,
		serializeJsonLd
	} from './site.ts';

	interface Props {
		title: string;
		/** Omit with `noindex` (404). */
		description?: string;
		/** Absolute canonical URL; Open Graph and Twitter tags are emitted only with it. */
		canonical?: string;
		noindex?: boolean;
		/** Adds `<link rel="alternate">` to the Atom feed. */
		feed?: boolean;
		jsonLd?: Record<string, unknown>;
	}

	let { title, description, canonical, noindex = false, feed = false, jsonLd }: Props = $props();

	const jsonLdTag = $derived(
		jsonLd ? `<script type="application/ld+json">${serializeJsonLd(jsonLd)}</` + 'script>' : ''
	);
</script>

<svelte:head>
	<title>{title}</title>
	{#if description}
		<meta name="description" content={description} />
	{/if}
	{#if noindex}
		<meta name="robots" content="noindex" />
	{/if}
	{#if canonical && !noindex}
		<link rel="canonical" href={canonical} />
		<meta property="og:type" content="website" />
		<meta property="og:site_name" content={SITE_NAME} />
		<meta property="og:url" content={canonical} />
		<meta property="og:title" content={title} />
		{#if description}
			<meta property="og:description" content={description} />
		{/if}
		<meta property="og:image" content={OG_IMAGE} />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content={OG_IMAGE_ALT} />
		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:title" content={title} />
		{#if description}
			<meta name="twitter:description" content={description} />
		{/if}
		<meta name="twitter:image" content={OG_IMAGE} />
		<meta name="twitter:image:alt" content={OG_IMAGE_ALT} />
	{/if}
	{#if feed}
		<link rel="alternate" type="application/atom+xml" title={FEED_TITLE} href={FEED_PATH} />
	{/if}
	{#if jsonLdTag}
		{@html jsonLdTag}
	{/if}
</svelte:head>
