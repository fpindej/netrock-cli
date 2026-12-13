<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';
	import Wordmark from './Wordmark.svelte';

	interface Props {
		pathname: string;
		siteVersion: string;
		netrockVersion: string;
	}

	let { pathname, siteVersion, netrockVersion }: Props = $props();

	const links = [
		{ href: '/#configure', label: 'Generator' },
		{ href: '/#run', label: 'Run it' },
		{ href: '/faq', label: 'FAQ' },
		{ href: '/changelog', label: 'Changelog' }
	];

	const GITHUB_URL = 'https://github.com/fpindej/netrock';

	let menu = $state<HTMLDetailsElement>();

	function isCurrent(href: string): boolean {
		return !href.includes('#') && (pathname === href || pathname === `${href}/`);
	}

	// Progressive enhancement for the <details> menu: Esc, link activation and outside click close it
	onMount(() => {
		const details = menu;
		if (!details) return;
		const close = (returnFocus: boolean) => {
			if (!details.open) return;
			details.open = false;
			if (returnFocus) details.querySelector('summary')?.focus();
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && details.open) close(true);
		};
		const onPointer = (event: PointerEvent) => {
			if (!details.contains(event.target as Node)) close(false);
		};
		const onClick = (event: MouseEvent) => {
			if ((event.target as HTMLElement).closest('a')) close(false);
		};
		document.addEventListener('keydown', onKey);
		document.addEventListener('pointerdown', onPointer);
		details.addEventListener('click', onClick);
		return () => {
			document.removeEventListener('keydown', onKey);
			document.removeEventListener('pointerdown', onPointer);
			details.removeEventListener('click', onClick);
		};
	});
</script>

<header class="site-header border-border-subtle sticky top-0 z-50 border-b">
	<div class="mx-auto flex h-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
		<a
			href="/"
			aria-label="netrock home"
			class="inline-flex min-h-11 items-center rounded-control pointer-fine:min-h-8"
		>
			<Wordmark />
		</a>
		<a
			href="/changelog"
			class="bg-raised text-text-muted hover:text-text hidden min-h-8 items-center rounded-control px-2 font-mono text-xs tabular-nums transition-colors duration-(--duration-hover) sm:inline-flex pointer-coarse:min-h-11"
		>
			v{siteVersion} / NETrock {netrockVersion}
		</a>

		<nav aria-label="Primary" class="ml-auto flex items-center gap-1">
			<ul class="hidden items-center gap-1 md:flex">
				{#each links as link (link.href)}
					<li>
						<a
							href={link.href}
							aria-current={isCurrent(link.href) ? 'page' : undefined}
							class="nav-link text-text-secondary hover:text-text inline-flex min-h-8 items-center rounded-control px-3 text-sm transition-colors duration-(--duration-hover) pointer-coarse:min-h-11"
						>
							{link.label}
						</a>
					</li>
				{/each}
			</ul>
			<a
				href={GITHUB_URL}
				aria-label="NETrock on GitHub"
				class="text-text-secondary hover:text-text inline-flex size-11 items-center justify-center rounded-control transition-colors duration-(--duration-hover) md:size-9 pointer-coarse:size-11"
			>
				<Icon name="github" size={20} />
			</a>
			<details bind:this={menu} class="menu md:hidden">
				<summary
					class="text-text-secondary hover:text-text inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-control"
				>
					<Icon name="menu" size={20} />
					<span class="sr-only">Menu</span>
				</summary>
				<div class="menu-panel bg-surface border-border-subtle absolute inset-x-0 border-b">
					<ul class="mx-auto max-w-[1440px] px-4 py-2 sm:px-6">
						{#each links as link (link.href)}
							<li>
								<a
									href={link.href}
									aria-current={isCurrent(link.href) ? 'page' : undefined}
									class="nav-link text-text hover:bg-raised flex min-h-12 items-center rounded-control px-3"
								>
									{link.label}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			</details>
		</nav>
	</div>
</header>

<style>
	.site-header {
		height: 56px;
		background-color: color-mix(in srgb, var(--color-bg) 85%, transparent);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	@supports not (backdrop-filter: blur(1px)) {
		.site-header {
			background-color: var(--color-bg);
		}
	}

	@media (max-height: 479px) {
		.site-header {
			height: 48px;
		}
	}

	.menu summary::-webkit-details-marker {
		display: none;
	}

	.menu-panel {
		top: 100%;
	}

	.nav-link[aria-current='page'] {
		color: var(--color-text);
		text-decoration: underline;
		text-decoration-color: var(--color-accent);
		text-decoration-thickness: 2px;
		text-underline-offset: 6px;
	}
</style>
