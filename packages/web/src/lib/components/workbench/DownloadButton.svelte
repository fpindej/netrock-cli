<script lang="ts" module>
	export type DownloadButtonState =
		'loading' | 'idle' | 'preparing' | 'zipping' | 'done' | 'failed';
</script>

<script lang="ts">
	import Icon from '../shell/Icon.svelte';

	interface Props {
		/** Idle label, e.g. "Download acme-shop.zip". */
		label: string;
		state: DownloadButtonState;
		/** Size of the finished ZIP, e.g. "2.1 MB". */
		size?: string;
		id?: string;
		/** Accessible name override (the mobile bar shows a short label). */
		ariaLabel?: string;
		describedBy?: string;
		class?: string;
		onclick: () => void;
	}

	let {
		label,
		state,
		size,
		id,
		ariaLabel,
		describedBy,
		class: className = '',
		onclick
	}: Props = $props();

	let text = $derived.by(() => {
		switch (state) {
			case 'loading':
				return 'Loading';
			case 'preparing':
				return 'Preparing generator';
			case 'zipping':
				return 'Building ZIP';
			case 'done':
				return size ? `Downloaded, ${size}` : 'Downloaded';
			default:
				return label;
		}
	});
	let busy = $derived(state === 'preparing' || state === 'zipping');
</script>

<button
	{id}
	type="button"
	aria-label={ariaLabel && state !== 'loading' && !busy && state !== 'done' ? ariaLabel : undefined}
	aria-disabled={state === 'loading' ? 'true' : undefined}
	aria-busy={busy ? 'true' : undefined}
	aria-describedby={describedBy}
	class="download bg-accent text-on-accent hover:bg-accent-hi inline-flex items-center justify-center gap-2 rounded-control font-mono text-sm font-semibold whitespace-nowrap transition-colors duration-(--duration-hover) {className}"
	onclick={() => {
		if (state === 'loading' || busy) return;
		onclick();
	}}
>
	{#if busy}
		<span class="spinner size-4 shrink-0 rounded-full border-2 border-current" aria-hidden="true"
		></span>
	{:else if state === 'done'}
		<Icon name="check" />
	{:else}
		<Icon name="download" />
	{/if}
	<span class="min-w-0 truncate">{text}</span>
</button>

<style>
	.download:active {
		transform: translateY(1px);
	}

	.download[aria-disabled='true'] {
		cursor: progress;
	}

	.spinner {
		border-right-color: transparent;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.download:active {
			transform: none;
		}

		.spinner {
			animation: none;
			border-right-color: currentColor;
			opacity: 0.6;
		}
	}

	@media (forced-colors: active) {
		.download {
			border: 1px solid ButtonText;
		}
	}
</style>
