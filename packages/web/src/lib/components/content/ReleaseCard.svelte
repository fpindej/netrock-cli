<script lang="ts">
	import type { ReleaseSummary } from '#lib/seo/changelog.ts';
	import InlineText from './InlineText.svelte';

	interface Props {
		release: ReleaseSummary;
	}

	let { release }: Props = $props();
</script>

<article
	aria-labelledby="release-{release.anchor}"
	class="min-w-0 rounded-card border border-border-subtle bg-surface p-5 sm:p-6"
>
	<header class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
		<h3 id="release-{release.anchor}" class="font-mono text-h3 text-text tabular-nums">
			{release.version}
		</h3>
		<time datetime={release.date} class="font-mono text-caption text-text-muted tabular-nums"
			>{release.date}</time
		>
		{#if release.tracks}
			<span class="font-mono text-caption text-text-secondary">Tracks NETrock {release.tracks}</span
			>
		{/if}
	</header>
	<ul
		class="mt-4 flex list-disc flex-col gap-2 pl-5 text-small text-text-secondary marker:text-text-muted"
	>
		{#each release.highlights as item, index (index)}
			<li class="max-w-[68ch] [overflow-wrap:anywhere]"><InlineText text={item} /></li>
		{/each}
	</ul>
	<a
		href="/changelog#{release.anchor}"
		class="mt-4 inline-flex min-h-8 items-center text-small text-accent-text underline-offset-4 hover:underline focus-visible:underline pointer-coarse:min-h-11"
		>Full changelog</a
	>
</article>
