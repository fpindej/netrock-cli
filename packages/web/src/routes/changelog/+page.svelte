<script lang="ts">
	import ClosingBand from '#lib/components/content/ClosingBand.svelte';
	import ReleaseArticle from '#lib/components/content/ReleaseArticle.svelte';
	import VersionIndex from '#lib/components/content/VersionIndex.svelte';
	import Icon from '#lib/components/shell/Icon.svelte';
	import { releases } from '#lib/seo/releases.ts';
	import { FEED_PATH, pageMeta } from '#lib/seo/site.ts';

	const linkClass =
		'inline-flex min-h-8 items-center gap-1.5 text-small text-accent-text underline-offset-4 hover:underline focus-visible:underline pointer-coarse:min-h-11';
</script>

<svelte:head>
	<title>{pageMeta.changelog.title}</title>
	<meta name="description" content={pageMeta.changelog.description} />
</svelte:head>

<div class="mx-auto w-full max-w-[1200px] px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-24 lg:px-8">
	<header class="max-w-[68ch]">
		<h1 class="text-h1-page text-text">Changelog</h1>
		<p class="mt-3 text-lead text-text-secondary">
			What changed in generated projects and on this site. Newest first.
		</p>
		<p class="mt-3 flex flex-wrap gap-x-6 gap-y-1">
			<a href={FEED_PATH} class={linkClass}>Atom feed</a>
			<a
				href="https://github.com/fpindej/netrock/releases"
				rel="noopener noreferrer"
				class={linkClass}
			>
				NETrock releases
				<Icon name="external" />
			</a>
		</p>
	</header>

	<div class="mt-10 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
		<div class="min-w-0">
			<VersionIndex {releases} />
		</div>
		<div class="mt-8 flex min-w-0 flex-col gap-12 lg:mt-0">
			{#each releases as release (release.anchor)}
				<ReleaseArticle {release} />
			{/each}
		</div>
	</div>
</div>

<ClosingBand />
