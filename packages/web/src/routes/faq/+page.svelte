<script lang="ts">
	import ClosingBand from '#lib/components/content/ClosingBand.svelte';
	import FaqItem from '#lib/components/content/FaqItem.svelte';
	import { faqGroups, faqJsonLd } from '#lib/components/content/faq.ts';
	import Seo from '#lib/seo/Seo.svelte';
	import { pageMeta } from '#lib/seo/site.ts';

	// The page ships no app JS; this opens the question a link points at
	const openTarget = `<script>(function(){function o(){var e=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));if(e&&e.tagName==='DETAILS'){e.open=true;e.scrollIntoView()}}addEventListener('DOMContentLoaded',o);addEventListener('hashchange',o)})()</${'script'}>`;
</script>

<svelte:head>
	{@html openTarget}
</svelte:head>

<Seo {...pageMeta.faq} jsonLd={faqJsonLd()} />

<div class="mx-auto w-full max-w-[1200px] px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-24 lg:px-8">
	<header class="max-w-[68ch]">
		<h1 class="text-h1-page text-text">Questions</h1>
		<p class="mt-3 text-lead text-text-secondary">
			Answers about the generator, the generated project, and privacy. Cannot find yours?
			<a
				href="https://github.com/fpindej/netrock/discussions"
				rel="noopener noreferrer"
				class="py-1 text-accent-text underline decoration-1 underline-offset-4 hover:decoration-2"
				>Open a discussion</a
			>.
		</p>
	</header>

	{#each faqGroups as group (group.id)}
		<section aria-labelledby="faq-{group.id}" class="mt-12 max-w-[80ch]">
			<h2 id="faq-{group.id}" class="text-h2 text-text">{group.title}</h2>
			<div class="mt-4 flex flex-col gap-2">
				{#each group.items as item (item.id)}
					<FaqItem {item} />
				{/each}
			</div>
		</section>
	{/each}
</div>

<ClosingBand />
