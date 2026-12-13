<script lang="ts">
	import DownloadButton, { type DownloadButtonState } from './DownloadButton.svelte';

	interface Props {
		visible: boolean;
		/** "Standard" or "Custom". */
		label: string;
		/** "935 files" or "about 900 files". */
		files: string;
		kebab: string;
		state: DownloadButtonState;
		size?: string;
		ondownload: () => void;
	}

	let { visible, label, files, kebab, state, size, ondownload }: Props = $props();
</script>

<div
	class="action-bar border-border-subtle fixed inset-x-0 bottom-0 z-40 border-t"
	hidden={!visible}
>
	<div class="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
		<p class="text-text-secondary line-clamp-2 min-w-0 flex-1 font-mono text-caption tabular-nums">
			{label} / {files}
		</p>
		<DownloadButton
			label="Download"
			ariaLabel="Download {kebab}.zip"
			{state}
			{size}
			class="min-h-11 max-w-[60%] min-w-[120px] shrink-0 px-3"
			onclick={ondownload}
		/>
	</div>
</div>

<style>
	.action-bar {
		padding: 0 env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px)
			env(safe-area-inset-left, 0px);
		background-color: color-mix(in srgb, var(--color-surface) 92%, transparent);
		backdrop-filter: blur(8px);
	}

	@supports not (backdrop-filter: blur(1px)) {
		.action-bar {
			background-color: var(--color-surface);
		}
	}

	@media (min-width: 1024px), (max-height: 479px) {
		.action-bar {
			display: none;
		}
	}
</style>
