<script lang="ts">
	import Icon from '#lib/components/shell/Icon.svelte';
	import type { Release } from '#lib/seo/changelog.ts';

	interface Props {
		releases: Release[];
	}

	let { releases }: Props = $props();
</script>

{#snippet versionLinks(rowClass: string)}
	<ul class="flex flex-col">
		{#each releases as release (release.anchor)}
			<li>
				<a
					href="#{release.anchor}"
					class="flex justify-between gap-3 rounded-control px-3 font-mono tabular-nums transition-colors duration-[120ms] hover:bg-raised {rowClass}"
				>
					<span class="text-small text-text">{release.version}</span>
					<span class="text-label text-text-muted">{release.date}</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<!-- Below 1024px: a disclosure above the releases -->
<details class="group rounded-card border border-border-subtle bg-surface lg:hidden">
	<summary
		class="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-card px-4 text-body font-semibold text-text [&::-webkit-details-marker]:hidden"
	>
		<Icon
			name="chevron-right"
			class="text-text-muted transition-transform duration-[180ms] group-open:rotate-90"
		/>
		Jump to version
	</summary>
	<nav aria-label="Versions" class="px-1 pb-2">
		{@render versionLinks('min-h-11 items-center py-2')}
	</nav>
</details>

<!-- From 1024px: a sticky rail beside the releases -->
<nav
	aria-label="Versions"
	class="sticky top-[72px] hidden [@media(max-height:479px)]:static max-h-[calc(100dvh-88px)] overflow-y-auto overscroll-contain lg:block"
>
	<p class="px-3 pb-2 font-mono text-label text-text-muted uppercase">Versions</p>
	{@render versionLinks('min-h-8 items-center py-1 pointer-coarse:min-h-11')}
</nav>
