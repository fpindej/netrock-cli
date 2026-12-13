<script lang="ts">
	interface Props {
		/** PascalCase project name. */
		pascal: string;
		/** Plan step titles extracted from setup.sh at build. */
		steps: string[];
	}

	let { pascal, steps }: Props = $props();

	let receipt = $derived(
		[
			'Plan',
			...steps.map((title, index) => `  ${index + 1}. ${title}`),
			`+ ${pascal} is ready`,
			'  Tests       passed',
			`  Commit      chore: initialize ${pascal}`
		].join('\n')
	);
</script>

<figure class="border-border-subtle bg-surface min-w-0 rounded-card border p-4 sm:p-5">
	<figcaption>
		<h3 class="text-text text-base font-semibold">What ./setup.sh prints</h3>
		<p class="text-caption text-text-muted mt-1">
			Shortened. Step names come from setup.sh in your project.
		</p>
	</figcaption>
	<pre
		class="bg-code text-snippet text-text-secondary mt-4 rounded-control p-3 font-mono whitespace-pre-wrap [overflow-wrap:anywhere]">{receipt}</pre>
</figure>
