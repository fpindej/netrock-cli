<script lang="ts">
	import LinkButton from '#lib/components/content/LinkButton.svelte';
	import Seo from '#lib/seo/Seo.svelte';
	import { pageMeta } from '#lib/seo/site.ts';
</script>

<Seo title={pageMeta.notFound.title} noindex />

<div class="mx-auto w-full max-w-[1200px] px-4 py-16 sm:px-6 md:py-24 lg:px-8">
	<h1 class="text-h1-page text-text">Nothing here</h1>
	<p class="mt-3 max-w-[68ch] text-lead text-text-secondary">
		This page does not exist or has moved.
	</p>
	<div class="mt-8 flex flex-wrap gap-3">
		<LinkButton href="/#configure">Open the generator</LinkButton>
		<LinkButton href="/faq" variant="secondary">Questions</LinkButton>
		<LinkButton href="/changelog" variant="secondary">Changelog</LinkButton>
	</div>
</div>
