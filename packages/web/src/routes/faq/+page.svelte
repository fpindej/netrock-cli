<script lang="ts">
	import ClosingBand from '#lib/components/content/ClosingBand.svelte';
	import FaqItem from '#lib/components/content/FaqItem.svelte';
	import { faqGroups } from '#lib/components/content/faq.ts';
	import { pageMeta } from '#lib/seo/site.ts';
</script>

<svelte:head>
	<title>{pageMeta.faq.title}</title>
	<meta name="description" content={pageMeta.faq.description} />
</svelte:head>

<div class="mx-auto w-full max-w-[1200px] px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-24 lg:px-8">
	<header class="max-w-[68ch]">
		<h1 class="text-h1-page text-text">Questions</h1>
		<p class="mt-3 text-lead text-text-secondary">
			Answers about the generator, the generated project, and privacy. Cannot find yours?
			<a
				href="https://github.com/fpindej/netrock/discussions"
				rel="noopener noreferrer"
				class="py-1 text-accent-text underline-offset-4 hover:underline focus-visible:underline"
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
