<script lang="ts">
	import { stats } from 'virtual:stats';

	const columns = [
		{
			title: 'Product',
			links: [
				{ href: '/#configure', label: 'Generator' },
				{ href: '/#run', label: 'Run it' },
				{ href: '/changelog', label: 'Changelog' },
				{ href: '/faq', label: 'FAQ' },
				{ href: '/why', label: 'Why netrock' }
			]
		},
		{
			title: 'Source',
			links: [
				{ href: 'https://github.com/fpindej/netrock-cli', label: 'netrock-cli on GitHub' },
				{ href: 'https://github.com/fpindej/netrock', label: 'NETrock template on GitHub' },
				{ href: 'https://discord.gg/5rHquRptSh', label: 'Discord' },
				{ href: '/changelog.xml', label: 'Atom feed' }
			]
		}
	];

	const securityUrl = `https://github.com/fpindej/netrock/blob/v${stats.netrockVersion}/SECURITY.md`;
	const linkClass =
		'text-text-secondary hover:text-text inline-flex min-h-8 items-center py-1 text-sm transition-colors duration-(--duration-hover) pointer-coarse:min-h-11 pointer-coarse:min-w-11';
</script>

<footer class="border-border-subtle border-t">
	<div class="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
		<div class="grid gap-8 sm:grid-cols-3">
			{#each columns as column (column.title)}
				<div class="min-w-0">
					<h2 class="text-text-muted font-mono text-label uppercase">{column.title}</h2>
					<ul class="mt-3">
						{#each column.links as link (link.href)}
							<li><a href={link.href} class={linkClass}>{link.label}</a></li>
						{/each}
					</ul>
				</div>
			{/each}
			<div class="min-w-0">
				<h2 class="text-text-muted font-mono text-label uppercase">Project</h2>
				<ul class="text-text-secondary mt-3 text-sm">
					<li class="py-1">Generator MIT licensed</li>
					<li class="py-1">No cookies, no analytics, no third-party requests</li>
					<li><a href={securityUrl} class={linkClass}>Security policy</a></li>
				</ul>
			</div>
		</div>
		<p class="text-text-muted mt-10 font-mono text-xs">
			Generated in your browser. Built by Filip Pindej.
		</p>
	</div>
</footer>
