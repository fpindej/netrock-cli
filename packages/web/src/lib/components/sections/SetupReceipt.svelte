<script lang="ts">
	interface Props {
		/** PascalCase project name. */
		pascal: string;
		/** Plan step titles extracted from setup.sh at build. */
		steps: string[];
	}

	let { pascal, steps }: Props = $props();

	interface Line {
		text: string;
		/** Columns that wrapped continuation lines indent by, so they align with the text. */
		hang: number;
	}

	let lines = $derived<Line[]>([
		{ text: 'Plan', hang: 0 },
		...steps.map((title, index) => {
			const marker = `  ${index + 1}. `;
			return { text: marker + title, hang: marker.length };
		}),
		{ text: `+ ${pascal} is ready`, hang: 2 },
		{ text: '  Tests       passed', hang: 14 },
		{ text: `  Commit      chore: initialize ${pascal}`, hang: 14 }
	]);
</script>

<figure class="border-border-subtle bg-surface min-w-0 rounded-card border p-4 sm:p-5">
	<figcaption>
		<h3 class="text-text text-base font-semibold">What ./setup.sh prints</h3>
		<p class="text-caption text-text-muted mt-1">
			Shortened. Step names come from setup.sh in your project.
		</p>
	</figcaption>
	<pre
		class="bg-code text-snippet text-text-secondary mt-4 rounded-control p-3 font-mono whitespace-pre-wrap [overflow-wrap:anywhere]">{#each lines as line, index (index)}<span
				class="block"
				style:padding-left="{line.hang}ch"
				style:text-indent="-{line.hang}ch">{line.text}</span
			>{/each}</pre>
</figure>
