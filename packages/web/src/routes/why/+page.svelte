<script lang="ts">
	import { featureDefinitions } from '@netrock/core';
	import { stats } from 'virtual:stats';
	import ClosingBand from '#lib/components/content/ClosingBand.svelte';
	import DependencyGraphStatic from '#lib/components/content/DependencyGraphStatic.svelte';
	import InlineText from '#lib/components/content/InlineText.svelte';
	import LinkButton from '#lib/components/content/LinkButton.svelte';
	import { layoutDependencyGraph } from '#lib/components/content/dependencyGraph.ts';
	import Icon from '#lib/components/shell/Icon.svelte';
	import { pageMeta } from '#lib/seo/site.ts';

	// Runs at prerender only (csr is off), so the layout costs the browser nothing
	const graph = layoutDependencyGraph(featureDefinitions);

	const link = 'py-1 text-accent-text underline-offset-4 hover:underline focus-visible:underline';
</script>

<svelte:head>
	<title>{pageMeta.why.title}</title>
	<meta name="description" content={pageMeta.why.description} />
</svelte:head>

<div class="mx-auto w-full max-w-[1200px] px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-24 lg:px-8">
	<article class="max-w-[68ch] text-text-secondary">
		<h1 class="text-h1-page text-text">Why netrock</h1>

		<h2 class="mt-10 text-h2 text-text">Why a generator, not a framework</h2>
		<p class="mt-4">
			<InlineText
				text="If you work in JavaScript, you have `create-next-app`, `create-svelte`, `create-t3-app` and dozens more. Rails has done this for twenty years. In .NET I never found anything like it. You either start from `dotnet new webapi` and spend days wiring authentication, EF Core, background jobs, email and the rest of the plumbing every real project needs, or you copy your last project and hope you renamed everything."
			/>
		</p>
		<p class="mt-4">
			netrock started as NETrock, my own production .NET and SvelteKit template that I kept reusing.
			Every new project meant cloning it, renaming things, deleting features I did not need and
			fixing the broken references. So I turned it into a generator: pick features, name the
			project, download a repository that builds, migrates and passes its tests on the first run. No
			runtime dependency, no hidden framework. Just your code.
		</p>

		<h2 class="mt-10 text-h2 text-text">Opinionated on purpose</h2>
		<p class="mt-4">
			Clean Architecture. The Result pattern. ProblemDetails with machine-readable error codes.
			PostgreSQL. Serilog. xUnit. These are choices made after running .NET in production, and they
			work well together.
		</p>
		<p class="mt-4">
			You might disagree with some of them, and that is fine. You own the code. There is no package
			to keep updated and no CLI to keep running. Change the architecture, swap the ORM, rewrite the
			auth: whatever makes sense for your team.
		</p>

		<h2 class="mt-10 text-h2 text-text">Built with Claude, reviewed by a human</h2>
		<p class="mt-4">
			This generator, from the template engine and dependency resolver to the page you are reading,
			was built almost entirely with Claude. NETrock itself is Claude-assisted too, but its
			architecture, conventions and security decisions come from years of professional .NET work,
			and every change is reviewed and tested before merge.
		</p>
		<p class="mt-4">
			Saying so is not a gimmick. AI is good at organizing patterns, keeping things consistent and
			building tooling around a well-understood codebase. The production experience behind it is
			human. The Claude Code setup ships in your project so you can see exactly how the work is
			done.
		</p>

		<h2 class="mt-10 text-h2 text-text">Where it is going</h2>
		<p class="mt-4">
			netrock follows NETrock releases. Each generator version names the NETrock release it tracks,
			and the changelog lists what changed in generated projects. Today it offers
			<span class="tabular-nums">{stats.featureCount}</span> features with a dependency graph that
			resolves for you. If something is broken,
			<a href="https://github.com/fpindej/netrock-cli/issues" rel="noopener noreferrer" class={link}
				>open an issue</a
			>. Pull requests are welcome.
		</p>

		<div class="mt-8 flex flex-wrap gap-3">
			<LinkButton href="/#configure">Open the generator</LinkButton>
			<LinkButton href="https://github.com/fpindej/netrock" variant="secondary" external>
				<Icon name="github" />
				NETrock on GitHub
			</LinkButton>
		</div>
	</article>

	<section aria-labelledby="dependencies-title" class="mt-16 md:mt-24">
		<h2 id="dependencies-title" class="text-h2 text-text">How features depend on each other</h2>
		<div class="mt-6">
			<DependencyGraphStatic layout={graph} />
		</div>
		<ul
			aria-label="Feature dependencies"
			class="mt-6 list-disc gap-x-10 pl-5 text-small text-text-secondary marker:text-text-muted md:columns-2 [&>li]:mb-1.5 [&>li]:break-inside-avoid"
		>
			{#each graph.sentences as sentence (sentence)}
				<li>{sentence}</li>
			{/each}
		</ul>
	</section>
</div>

<ClosingBand />
