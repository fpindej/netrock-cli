<script lang="ts">
	import { onMount } from 'svelte';
	import { revealOnScroll } from '#lib/motion.ts';
	import ReleaseCard from '#lib/components/content/ReleaseCard.svelte';
	import type { ReleaseSummary } from '#lib/seo/changelog.ts';

	interface Props {
		/**
		 * The newest release, trimmed. Pass it from prerendered load data: importing
		 * `#lib/seo/releases.ts` in hydrated code ships the whole changelog.
		 */
		release: ReleaseSummary;
	}

	let { release }: Props = $props();

	let root: HTMLElement | undefined = $state();

	onMount(() => (root ? revealOnScroll(root) : undefined));
</script>

<section
	bind:this={root}
	id="latest-release"
	aria-labelledby="latest-release-title"
	class="border-border-subtle border-t py-16 md:py-24"
>
	<div class="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
		<h2 id="latest-release-title" data-reveal class="text-h2 text-text">Latest release</h2>
		<div data-reveal class="mt-8 max-w-[860px]">
			<ReleaseCard {release} />
		</div>
	</div>
</section>
