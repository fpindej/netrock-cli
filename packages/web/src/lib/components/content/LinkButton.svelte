<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		href: string;
		variant?: 'primary' | 'secondary';
		/** Opens an external site; adds `rel="noopener noreferrer"`. */
		external?: boolean;
		children: Snippet;
	}

	let { href, variant = 'primary', external = false, children }: Props = $props();
</script>

<a
	{href}
	rel={external ? 'noopener noreferrer' : undefined}
	class="inline-flex min-h-9 items-center justify-center gap-2 rounded-control px-4 py-1.5 text-small font-semibold transition-colors duration-[120ms] active:translate-y-px motion-reduce:active:translate-y-0 pointer-coarse:min-h-11 {variant ===
	'primary'
		? 'bg-accent text-on-accent hover:bg-accent-hi'
		: 'border border-border-control text-text hover:bg-raised'}"
>
	{@render children()}
</a>
