<script lang="ts">
	import { onMount } from 'svelte';
	import { revealOnScroll } from '#lib/motion.ts';
	import FaqItem from '#lib/components/content/FaqItem.svelte';
	import { faqTeaser } from '#lib/components/content/faq.ts';

	let root: HTMLElement | undefined = $state();

	onMount(() => (root ? revealOnScroll(root) : undefined));
</script>

<section
	bind:this={root}
	id="questions"
	aria-labelledby="questions-title"
	class="border-border-subtle border-t py-16 md:py-24"
>
	<div class="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
		<h2 id="questions-title" data-reveal class="text-h2 text-text">Questions</h2>
		<ul class="mt-8 flex max-w-[860px] flex-col gap-3">
			{#each faqTeaser as item (item.id)}
				<li data-reveal class="min-w-0">
					<FaqItem {item} page="/faq" />
				</li>
			{/each}
		</ul>
		<a
			href="/faq"
			data-reveal
			class="text-accent-text mt-6 inline-flex min-h-8 items-center underline-offset-2 hover:underline focus-visible:underline pointer-coarse:min-h-11"
		>
			All questions
		</a>
	</div>
</section>
