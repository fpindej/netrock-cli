<script lang="ts">
	import { onMount } from 'svelte';
	import { revealOnScroll } from '#lib/motion.ts';
	import FitCards from './FitCards.svelte';
	import LimitsList from './LimitsList.svelte';

	let root: HTMLElement | undefined = $state();

	onMount(() => (root ? revealOnScroll(root) : undefined));
</script>

<section
	bind:this={root}
	id="fit"
	aria-labelledby="fit-title"
	class="border-border-subtle border-t py-16 md:py-24"
>
	<div class="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
		<h2 id="fit-title" data-reveal class="text-h2 text-text">Is it a fit?</h2>
		<div class="mt-8">
			<FitCards />
		</div>
		<div class="mt-12 md:mt-16">
			<LimitsList />
		</div>
	</div>
</section>
