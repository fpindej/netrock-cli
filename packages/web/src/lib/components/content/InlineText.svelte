<script lang="ts">
	import { toSegments } from '#lib/seo/inline.ts';

	interface Props {
		/** Text with backtick code spans. */
		text: string;
	}

	let { text }: Props = $props();

	const segments = $derived(toSegments(text));
</script>

{#each segments as segment, index (index)}{#if segment.code}<code
			class="rounded-[4px] bg-raised px-1 py-px font-mono text-[max(0.875em,0.75rem)] text-text [overflow-wrap:anywhere]"
			>{segment.text}</code
		>{:else}{segment.text}{/if}{/each}
