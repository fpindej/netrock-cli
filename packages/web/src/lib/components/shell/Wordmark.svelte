<script lang="ts">
	interface Props {
		size?: 20 | 28;
	}

	let { size = 20 }: Props = $props();
</script>

<span class="inline-flex items-center gap-2 font-mono font-semibold" class:text-lg={size === 28}>
	<svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
		<rect x="2" y="3" width="16" height="3" rx="1" class="fill-text-muted" />
		<rect x="2" y="8.5" width="16" height="3" rx="1" class="fill-text-muted" />
		<rect x="2" y="14" width="16" height="3" rx="1" class="fill-text-muted" />
		<rect x="11" y="1" width="3" height="18" rx="1" class="fill-accent" />
	</svg>
	<span><span class="text-accent-text">net</span><span class="text-text">rock</span></span>
</span>
