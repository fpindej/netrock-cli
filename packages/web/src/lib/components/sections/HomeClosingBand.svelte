<script lang="ts">
	/** The hash scroll lands on the generator; then the name field takes focus. */
	function focusName() {
		requestAnimationFrame(() => {
			document.getElementById('project-name')?.focus({ preventScroll: true });
		});
	}
</script>

<section aria-labelledby="home-closing-title" class="border-border-subtle border-t">
	<div
		class="mx-auto flex w-full max-w-[1200px] flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between md:py-24 lg:px-8"
	>
		<h2 id="home-closing-title" class="text-h2 text-text min-w-0 max-w-[28ch]">
			Your project name is the only thing left to decide.
		</h2>
		<a
			href="#configure"
			onclick={focusName}
			class="bg-accent text-on-accent hover:bg-accent-hi text-small inline-flex min-h-11 shrink-0 items-center justify-center rounded-control px-5 font-semibold transition-colors duration-(--duration-hover) active:translate-y-px motion-reduce:active:translate-y-0"
		>
			Back to the generator
		</a>
	</div>
</section>
