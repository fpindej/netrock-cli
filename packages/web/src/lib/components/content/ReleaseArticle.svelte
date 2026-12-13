<script lang="ts">
	import Icon from '#lib/components/shell/Icon.svelte';
	import type { Release } from '#lib/seo/changelog.ts';
	import InlineText from './InlineText.svelte';
	import SectionBadge from './SectionBadge.svelte';

	interface Props {
		release: Release;
	}

	let { release }: Props = $props();
</script>

<article
	id={release.anchor}
	aria-labelledby="{release.anchor}-title"
	class="scroll-mt-[72px] border-l-2 border-transparent pl-4 target:border-accent forced-colors:border-[Canvas] forced-colors:target:border-[Highlight] sm:pl-6"
>
	<header class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
		<h2 id="{release.anchor}-title" class="text-h2 text-text tabular-nums">{release.version}</h2>
		<time datetime={release.date} class="font-mono text-caption text-text-muted tabular-nums"
			>{release.date}</time
		>
		{#if release.tracks}
			<span class="font-mono text-caption text-text-secondary">Tracks NETrock {release.tracks}</span
			>
		{/if}
		<a
			href="#{release.anchor}"
			aria-label="Link to version {release.version}"
			class="inline-flex min-h-8 items-center gap-1.5 font-mono text-caption text-accent-text underline-offset-4 hover:underline focus-visible:underline pointer-coarse:min-h-11"
		>
			<Icon name="link" />
			Link
		</a>
	</header>

	{#each release.sections as section, index (index)}
		{#if section.items.length}
			<h3 class="mt-5"><SectionBadge title={section.title} /></h3>
			<ul
				class="mt-3 flex list-disc flex-col gap-2 pl-5 text-text-secondary marker:text-text-muted"
			>
				{#each section.items as item, itemIndex (itemIndex)}
					<li class="[overflow-wrap:anywhere]"><InlineText text={item} /></li>
				{/each}
			</ul>
		{/if}
	{/each}
</article>
