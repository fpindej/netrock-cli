<script lang="ts">
	interface Props {
		links: { href: string; label: string }[];
	}

	let { links }: Props = $props();
</script>

<ul class="skip-links">
	{#each links as link (link.href)}
		<li>
			<a
				href={link.href}
				class="bg-accent text-on-accent fixed top-2 left-[max(0.5rem,env(safe-area-inset-left))] z-[100] inline-flex min-h-11 items-center rounded-control px-4 font-mono text-sm font-semibold"
			>
				{link.label}
			</a>
		</li>
	{/each}
</ul>

<style>
	.skip-links a:not(:focus) {
		position: absolute;
		width: 1px;
		height: 1px;
		min-height: 0;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
