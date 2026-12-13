<script lang="ts" module>
	import { workbench } from '#lib/components/workbench/workbench.svelte.ts';

	type Os = 'posix' | 'windows';

	/** The only key the site writes to storage. */
	const STORAGE_KEY = 'netrock.os';

	let restored = false;

	/** Applies the stored OS choice, else the detected platform. Browser only, once per page. */
	function restoreOs(): void {
		if (restored) return;
		restored = true;
		let stored: string | null = null;
		try {
			stored = localStorage.getItem(STORAGE_KEY);
		} catch {
			// Storage can be blocked; fall back to detection
		}
		if (stored === 'posix' || stored === 'windows') {
			workbench.os = stored;
			return;
		}
		const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
		const platform = nav.userAgentData?.platform || navigator.platform || '';
		workbench.os = platform.includes('Win') ? 'windows' : 'posix';
	}

	function saveOs(os: Os): void {
		workbench.os = os;
		try {
			localStorage.setItem(STORAGE_KEY, os);
		} catch {
			// The choice still applies for this visit
		}
	}
</script>

<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import type { NextSteps } from '@netrock/core';
	import { announcer } from '#lib/announce.svelte.ts';
	import Icon from '#lib/components/shell/Icon.svelte';
	import CommandBlock from './CommandBlock.svelte';
	import Tabs from './Tabs.svelte';
	import { COPIED_MS, copyText } from './clipboard.ts';

	interface Props {
		steps: NextSteps;
		/** `panel` is the compact form inside the project panel (no captions). */
		variant: 'panel' | 'section';
		/** Prefix for element ids; must be unique on the page. */
		idPrefix: string;
	}

	let { steps, variant, idPrefix }: Props = $props();

	const OS_TABS: { id: Os; label: string }[] = [
		{ id: 'posix', label: 'macOS / Linux' },
		{ id: 'windows', label: 'Windows (PowerShell)' }
	];

	let compact = $derived(variant === 'panel');
	let os = $derived(workbench.os);
	let allCommands = $derived(steps.steps.map((s) => s.command[os]).join('\n'));

	let copyAll = $state<'idle' | 'copied' | 'fallback'>('idle');
	let fallback: HTMLTextAreaElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;

	onMount(restoreOs);
	onDestroy(() => clearTimeout(timer));

	function selectOs(id: string) {
		if (id === 'posix' || id === 'windows') saveOs(id);
		if (copyAll === 'fallback') copyAll = 'idle';
	}

	async function copyAllCommands() {
		clearTimeout(timer);
		if (await copyText(allCommands)) {
			copyAll = 'copied';
			announcer.say('Commands copied.');
			timer = setTimeout(() => (copyAll = 'idle'), COPIED_MS);
			return;
		}
		copyAll = 'fallback';
		await tick();
		fallback?.focus();
		fallback?.select();
	}
</script>

<div class="min-w-0">
	<p class="text-text-secondary {compact ? 'text-caption' : 'text-small'}">
		You need:
		{#each steps.prerequisites as item, index (item.id)}
			<a
				href={item.url}
				rel="noreferrer"
				class="text-accent-text py-1 underline-offset-2 hover:underline focus-visible:underline"
				>{item.label}</a
			>{index < steps.prerequisites.length - 1 ? ', ' : ''}
		{/each}
	</p>

	<div class={compact ? 'mt-3' : 'mt-6'}>
		<Tabs tabs={OS_TABS} selected={os} onselect={selectOs} {idPrefix} label="Operating system" />

		{#each OS_TABS as tab (tab.id)}
			<div
				role="tabpanel"
				id="{idPrefix}-panel-{tab.id}"
				aria-labelledby="{idPrefix}-tab-{tab.id}"
				tabindex="0"
				hidden={tab.id !== os}
				class="rounded-control pt-4"
			>
				<ol class="flex flex-col {compact ? 'gap-4' : 'gap-6'}">
					{#each steps.steps as step, index (step.id)}
						<li class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3">
							<span
								class="border-border-control text-text-secondary mt-0.5 inline-flex size-6 items-center justify-center rounded-full border font-mono text-xs tabular-nums"
								aria-hidden="true">{index + 1}</span
							>
							<div class="min-w-0">
								{#if compact}
									<h4 class="text-small text-text font-semibold">{step.title}</h4>
								{:else}
									<h3 class="text-text text-base font-semibold">{step.title}</h3>
								{/if}
								{#if step.caption && !compact}
									<p class="text-small text-text-secondary mt-1 max-w-[68ch]">{step.caption}</p>
								{/if}
								<div class="mt-2">
									<CommandBlock
										command={step.command[tab.id]}
										label="Copy step {index + 1} command"
									/>
								</div>
							</div>
						</li>
					{/each}
					<li class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3">
						<span
							class="border-border-control text-text-secondary mt-0.5 inline-flex size-6 items-center justify-center rounded-full border font-mono text-xs tabular-nums"
							aria-hidden="true">{steps.steps.length + 1}</span
						>
						<div class="min-w-0">
							{#if compact}
								<h4 class="text-small text-text font-semibold">Open</h4>
							{:else}
								<h3 class="text-text text-base font-semibold">Open</h3>
							{/if}
							<ul class="text-small mt-2 flex flex-col gap-1">
								{#each steps.urls as url (url.id)}
									<li class="min-w-0 [overflow-wrap:anywhere]">
										<span class="text-text-secondary">{url.label}:</span>
										<a
											href={url.url}
											rel="noreferrer"
											class="text-accent-text py-1 font-mono text-[0.8125rem] tabular-nums underline-offset-2 hover:underline focus-visible:underline"
											>{url.url}</a
										>
									</li>
								{/each}
							</ul>
							{#if steps.signIn}
								<p class="text-small text-text-secondary mt-2 [overflow-wrap:anywhere]">
									{steps.signIn}
								</p>
							{/if}
						</div>
					</li>
				</ol>
			</div>
		{/each}
	</div>

	<div class="mt-5">
		<button
			type="button"
			onclick={copyAllCommands}
			class="border-border-control text-text hover:bg-raised inline-flex min-h-9 items-center gap-2 rounded-control border px-3 text-sm transition-colors duration-(--duration-hover) pointer-coarse:min-h-11"
		>
			<Icon
				name={copyAll === 'copied' ? 'check' : 'copy'}
				class={copyAll === 'copied' ? 'text-success' : ''}
			/>
			{copyAll === 'copied' ? 'Copied' : 'Copy all commands'}
		</button>
		{#if copyAll === 'fallback'}
			<label class="mt-3 block">
				<span class="text-caption text-text-muted">All commands (copy with your keyboard)</span>
				<textarea
					bind:this={fallback}
					readonly
					rows={steps.steps.length}
					value={allCommands}
					class="bg-code border-border-control text-snippet text-text mt-1 block w-full resize-none rounded-control border p-2 font-mono"
				></textarea>
			</label>
		{/if}
	</div>
</div>
