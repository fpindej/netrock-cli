<script lang="ts">
	import Icon from '#lib/components/shell/Icon.svelte';
	import InlineText from './InlineText.svelte';
	import type { FaqEntry } from './faq.ts';

	interface Props {
		item: FaqEntry;
		/** Page the "Link to this question" anchor points at; the current page when empty. */
		page?: string;
	}

	let { item, page = '' }: Props = $props();
</script>

<details
	id={item.id}
	class="group scroll-mt-[72px] rounded-card border border-border-subtle bg-surface target:border-accent"
>
	<summary
		class="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-card px-4 py-3 transition-colors duration-[120ms] hover:bg-raised [&::-webkit-details-marker]:hidden"
	>
		<Icon
			name="chevron-right"
			class="text-text-muted transition-transform duration-[180ms] group-open:rotate-90"
		/>
		<h3 class="min-w-0 text-body font-semibold text-text">{item.q}</h3>
	</summary>
	<div class="px-4 pb-4 sm:pl-11">
		<p class="max-w-[68ch] text-text-secondary"><InlineText text={item.a} /></p>
		<a
			href="{page}#{item.id}"
			class="mt-2 inline-flex min-h-8 items-center gap-1.5 font-mono text-caption text-accent-text underline-offset-4 hover:underline focus-visible:underline pointer-coarse:min-h-11"
		>
			<Icon name="link" />
			Link to this question
		</a>
	</div>
</details>
