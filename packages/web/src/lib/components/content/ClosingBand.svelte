<script lang="ts">
	import LinkButton from './LinkButton.svelte';
</script>

<section aria-labelledby="closing-title" class="border-t border-border-subtle">
	<div
		class="mx-auto flex w-full max-w-[1200px] flex-col items-start gap-4 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between md:py-24 lg:px-8"
	>
		<div class="min-w-0">
			<h2 id="closing-title" class="text-h2 text-text">Ready when you are.</h2>
			<p class="mt-2 text-text-secondary">Pick features, name it, download. About a minute.</p>
		</div>
		<LinkButton href="/#configure">Open the generator</LinkButton>
	</div>
</section>
