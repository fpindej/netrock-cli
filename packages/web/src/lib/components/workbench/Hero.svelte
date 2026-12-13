<script lang="ts">
	import Icon from '../shell/Icon.svelte';

	interface Props {
		netrockVersion: string;
	}

	let { netrockVersion }: Props = $props();

	const chips = ['.NET 10', 'Aspire 17', 'PostgreSQL', 'SvelteKit', 'Open source'];
</script>

<div class="mx-auto max-w-[1440px] px-4 pt-8 pb-6 sm:px-6 lg:px-8 lg:pt-6 lg:pb-0">
	<div class="grid gap-x-10 gap-y-4 lg:grid-cols-12 lg:items-end">
		<div class="min-w-0 lg:col-span-7">
			<p class="text-text-muted font-mono text-label uppercase">
				Project generator for NETrock {netrockVersion}
			</p>
			<h1 class="text-display text-text mt-3 max-w-[20ch] lg:max-w-none">
				Production-ready .NET 10, configured in your browser.
			</h1>
		</div>
		<div class="min-w-0 lg:col-span-5">
			<!-- Body size beside the H1 until 1536px keeps the band short enough for Download above the fold -->
			<p class="text-lead lg:text-body 2xl:text-lead text-text-secondary max-w-[62ch]">
				Pick features, name your project, download a ZIP. You get a Clean Architecture API and an
				optional SvelteKit frontend with auth, roles, admin, jobs, email and storage already wired.
				One script builds it, creates the first migration, runs the tests and commits.
			</p>
			<ul class="mt-3 flex flex-wrap gap-2 lg:mt-2 2xl:mt-3" aria-label="Stack">
				{#each chips as chip (chip)}
					<li
						class="bg-raised text-text-secondary inline-flex h-7 items-center rounded-control px-2.5 font-mono text-xs"
					>
						{chip}
					</li>
				{/each}
			</ul>
			<p class="text-text-muted mt-2 flex items-center gap-1.5 text-caption">
				<Icon name="lock" />
				No sign-up. Nothing leaves your browser.
			</p>
		</div>
	</div>
</div>
