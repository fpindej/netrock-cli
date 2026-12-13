<script lang="ts">
	import { announcer } from '#lib/announce.svelte.ts';
	import Icon from '../shell/Icon.svelte';
	import LiveAnnouncer from '../shell/LiveAnnouncer.svelte';
	import FilesPanel from './FilesPanel.svelte';

	interface Props {
		open: boolean;
		onclose: () => void;
	}

	let { open, onclose }: Props = $props();

	let dialog = $state<HTMLDialogElement>();
	let opener: HTMLElement | null = null;

	$effect(() => {
		const el = dialog;
		if (!el) return;
		if (open && !el.open) {
			opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
			el.showModal();
			announcer.setScope('dialog');
		} else if (!open && el.open) {
			el.close();
		}
	});
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="files-dialog-title"
	class="files-dialog bg-bg text-text m-0 h-dvh max-h-dvh w-full max-w-full p-0"
	onclose={() => {
		announcer.setScope('page');
		onclose();
		opener?.focus();
	}}
>
	<!-- The page's live region is inert while the dialog is modal -->
	<LiveAnnouncer scope="dialog" />
	{#if open}
		<div class="flex h-full flex-col">
			<div class="border-border-subtle flex shrink-0 items-center gap-3 border-b px-4 py-1">
				<h2 id="files-dialog-title" class="text-text text-h3 font-semibold">Files</h2>
				<button
					type="button"
					class="text-text-secondary hover:text-text hover:bg-raised ml-auto inline-flex size-11 items-center justify-center rounded-control"
					onclick={() => dialog?.close()}
				>
					<Icon name="close" size={20} />
					<span class="sr-only">Close</span>
				</button>
			</div>
			<div class="min-h-0 flex-1 overflow-y-auto px-4 py-3">
				<FilesPanel variant="dialog" />
			</div>
		</div>
	{/if}
</dialog>

<style>
	.files-dialog {
		padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px)
			env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
		overscroll-behavior: contain;
	}

	.files-dialog::backdrop {
		background-color: var(--color-bg);
	}
</style>
