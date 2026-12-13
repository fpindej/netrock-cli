<script lang="ts">
	import { tick } from 'svelte';
	import { stats } from 'virtual:stats';
	import { getNextSteps } from '@netrock/core';
	import { encodeConfig } from '#lib/urlState.ts';
	import { config } from '#lib/state/config.svelte.ts';
	import { engine } from '#lib/state/engine.svelte.ts';
	import Icon from '../shell/Icon.svelte';
	import NextSteps from '../sections/NextSteps.svelte';
	import Tabs from '../sections/Tabs.svelte';
	import AdvancedSettings from './AdvancedSettings.svelte';
	import DownloadButton, { type DownloadButtonState } from './DownloadButton.svelte';
	import FilesPanel from './FilesPanel.svelte';
	import { formatBytes } from './format.ts';
	import LastChange from './LastChange.svelte';
	import LayerMap from './LayerMap.svelte';
	import PresetPicker, { type PresetView } from './PresetPicker.svelte';
	import ProjectNameField from './ProjectNameField.svelte';
	import ProjectStats from './ProjectStats.svelte';
	import ShareButton from './ShareButton.svelte';
	import { SECONDARY, TEXT_BUTTON } from './styles.ts';
	import { PRESET_LABELS, workbench } from './workbench.svelte.ts';

	const ISSUES_URL = 'https://github.com/fpindej/netrock-cli/issues';

	let variant = $derived(config.frontend ? ('frontend' as const) : ('api' as const));
	let presets: PresetView[] = $derived([
		{
			id: 'minimal',
			name: 'Minimal',
			description: `API core, no authentication. ${stats.presetFiles.minimal[variant]} files.`,
			files: stats.presetFiles.minimal[variant]
		},
		{
			id: 'standard',
			name: 'Standard',
			badge: 'Recommended',
			description: `Auth, admin with roles, jobs, audit trail, Claude Code setup. ${stats.presetFiles.standard[variant]} files.`,
			files: stats.presetFiles.standard[variant]
		},
		{
			id: 'full',
			name: 'Full',
			description: `Every backend feature and all 10 OAuth providers. ${stats.presetFiles.full[variant]} files.`,
			files: stats.presetFiles.full[variant]
		}
	]);

	let kebab = $derived(config.names.kebabCase);
	let downloadState: DownloadButtonState = $derived(
		workbench.hydrated ? engine.downloadState : 'loading'
	);
	let zipSize = $derived(
		engine.lastZipBytes === null ? undefined : formatBytes(engine.lastZipBytes)
	);
	let showFiles = $derived(workbench.wide && workbench.tab === 'files');
	let alertIds = $derived(
		[
			workbench.blockMessage && 'download-block',
			engine.status === 'error' && 'download-load-error',
			engine.downloadState === 'failed' && 'download-failed'
		]
			.filter(Boolean)
			.join(' ') || undefined
	);
	let nextSteps = $derived(workbench.downloaded ? getNextSteps(workbench.downloaded) : null);

	// Swapped panels fade in. The class is set once the first swap happened, so nothing animates on load
	let tabSwapped = $state(false);
	let viewSwapped = $state(false);
	$effect(() => {
		void workbench.tab;
		return () => (tabSwapped = true);
	});
	$effect(() => {
		void workbench.view;
		return () => (viewSwapped = true);
	});

	function shareUrl(): string {
		const qs = encodeConfig(config.config);
		return `${location.origin}/${qs ? `?${qs}` : ''}`;
	}

	function openFiles() {
		engine.start();
		workbench.filesOpen = true;
	}

	/** The reset button goes away once a preset matches, so focus moves to its radio. */
	async function resetPreset() {
		workbench.applyPreset(config.lastPresetId);
		await tick();
		document.querySelector<HTMLInputElement>('input[name="preset"]:checked')?.focus();
	}

	/** The notice removes itself, so focus moves on to the name field. */
	async function dismissNotice() {
		workbench.notice = false;
		await tick();
		document.getElementById('project-name')?.focus();
	}

	async function backToSummary() {
		workbench.view = 'summary';
		await tick();
		document.getElementById('download')?.focus();
	}
</script>

<aside
	id="project-panel"
	aria-label="Project and download"
	class="panel bg-surface border-border-subtle flex min-w-0 flex-col rounded-panel border"
	class:files-open={showFiles}
>
	<div class="hidden shrink-0 px-4 pt-1 lg:block">
		<Tabs
			tabs={[
				{ id: 'project', label: 'Project' },
				{ id: 'files', label: `Files (${workbench.files.files})` }
			]}
			selected={workbench.tab}
			onselect={(id) => {
				workbench.tab = id === 'files' ? 'files' : 'project';
				if (id === 'files') engine.start();
			}}
			idPrefix="panel"
			label="Project panel"
		/>
	</div>

	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		id="panel-panel-project"
		role={workbench.wide ? 'tabpanel' : undefined}
		aria-labelledby={workbench.wide ? 'panel-tab-project' : undefined}
		tabindex={workbench.wide ? 0 : undefined}
		hidden={showFiles}
		class="flex min-w-0 flex-col gap-5 p-4 outline-offset-[-2px] lg:gap-4"
		class:panel-swap={tabSwapped}
	>
		{#if workbench.notice}
			<div
				role="status"
				class="border-info bg-bg flex items-start gap-2 rounded-control border p-3 text-caption"
			>
				<Icon name="info" class="text-info mt-0.5" />
				<p class="text-text-secondary min-w-0 flex-1">
					Some settings in this link were not recognized and were reset to defaults.
				</p>
				<button
					type="button"
					class="text-text-muted hover:text-text -m-2 inline-flex size-8 shrink-0 items-center justify-center rounded-control pointer-coarse:size-11"
					onclick={dismissNotice}
				>
					<Icon name="close" />
					<span class="sr-only">Dismiss</span>
				</button>
			</div>
		{/if}

		<ProjectNameField
			value={config.name}
			error={config.nameError}
			showError={workbench.reveal.name}
			names={config.names}
			onchange={(value) => config.setName(value)}
			onreveal={() => (workbench.reveal.name = true)}
		/>

		<PresetPicker
			{presets}
			value={config.presetId}
			lastPreset={PRESET_LABELS[config.lastPresetId]}
			describe={workbench.wide}
			onselect={(id) => workbench.applyPreset(id)}
			onreset={resetPreset}
		/>

		<div class="flex min-w-0 flex-col gap-2">
			<DownloadButton
				id="download"
				label="Download {kebab}.zip"
				state={downloadState}
				size={zipSize}
				describedBy={alertIds}
				class="min-h-12 w-full px-4"
				onclick={() => workbench.download()}
			/>
			{#if workbench.blockMessage}
				<p
					id="download-block"
					role="alert"
					class="text-danger flex items-start gap-1.5 text-caption"
				>
					<Icon name="warning" class="mt-0.5" />
					{workbench.blockMessage}
				</p>
			{/if}
			{#if engine.status === 'error'}
				<div id="download-load-error" role="alert" class="flex flex-wrap items-center gap-2">
					<p class="text-danger flex items-start gap-1.5 text-caption">
						<Icon name="warning" class="mt-0.5" />
						Could not load templates. Check your connection and retry.
					</p>
					<button type="button" class={SECONDARY} onclick={() => engine.retry()}>Retry</button>
				</div>
			{/if}
			{#if engine.downloadState === 'failed'}
				<div id="download-failed" role="alert" class="flex flex-wrap items-center gap-2">
					<p class="text-danger flex items-start gap-1.5 text-caption">
						<Icon name="warning" class="mt-0.5" />
						Could not build the ZIP. Try again, or report it on GitHub.
					</p>
					<button type="button" class={SECONDARY} onclick={() => workbench.download()}
						>Try again</button
					>
					<a href={ISSUES_URL} rel="noreferrer" class={TEXT_BUTTON}>
						Report it on GitHub
						<Icon name="external" />
					</a>
				</div>
			{/if}
			<ShareButton getUrl={shareUrl} />
			<button type="button" class="{SECONDARY} w-full lg:hidden" onclick={openFiles}>
				<Icon name="folder" />
				Preview files
			</button>
			<p class="text-text-muted text-caption">Built in your browser. Nothing is uploaded.</p>
		</div>

		{#if workbench.view === 'next' && workbench.downloaded && nextSteps}
			<section
				aria-labelledby="next-steps-title"
				class="border-border-subtle border-t pt-4"
				class:panel-swap={viewSwapped}
			>
				<h3 id="next-steps-title" tabindex="-1" class="text-text text-h3 font-semibold">
					Next steps for {workbench.downloaded.names.kebabCase}
				</h3>
				<div class="mt-3">
					<NextSteps steps={nextSteps} variant="panel" idPrefix="panel-os" />
				</div>
				<button type="button" class="{TEXT_BUTTON} mt-4" onclick={backToSummary}>
					Back to summary
				</button>
			</section>
		{:else}
			<div
				class="border-border-subtle flex min-w-0 flex-col gap-4 border-t pt-4"
				class:panel-swap={viewSwapped}
			>
				<ProjectStats
					features={workbench.featureCount}
					files={workbench.files.files}
					approx={workbench.files.approx}
					zipBytes={engine.result?.approxZipBytes}
				/>
				<LastChange
					change={workbench.change}
					canUndo={config.canUndo}
					onundo={() => workbench.undo()}
				/>
				<LayerMap rows={workbench.layerRows} ready={workbench.layerRows !== null} />
			</div>
		{/if}

		<AdvancedSettings
			open={workbench.advancedOpen}
			port={config.portText}
			portError={config.portError}
			base={config.basePort}
			ports={config.ports}
			features={config.resolved}
			superuser={config.superuser}
			superuserErrors={config.superuserErrors}
			showPortError={workbench.reveal.port}
			showSuperuserErrors={workbench.reveal.superuser}
			authOn={config.resolved.has('auth')}
			ontoggle={(open) => (workbench.advancedOpen = open)}
			onport={(value) => config.setPort(value)}
			onsuperuser={(value) => config.setSuperuser(value)}
			onrevealport={() => (workbench.reveal.port = true)}
			onrevealsuperuser={() => (workbench.reveal.superuser = true)}
		/>
	</div>

	<!-- Always rendered so the Files tab's aria-controls has a target -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		id="panel-panel-files"
		role={workbench.wide ? 'tabpanel' : undefined}
		aria-labelledby={workbench.wide ? 'panel-tab-files' : undefined}
		tabindex={workbench.wide ? 0 : undefined}
		hidden={!showFiles}
		class="files-body min-h-0 flex-1 p-4 outline-offset-[-2px]"
		class:panel-swap={tabSwapped}
	>
		{#if showFiles}
			<FilesPanel variant="tab" />
		{/if}
	</div>
</aside>

<style>
	@media (min-width: 1024px) and (min-height: 480px) {
		.panel {
			position: sticky;
			top: 72px;
			max-height: calc(100dvh - 88px);
			overflow-y: auto;
			overscroll-behavior: contain;
		}

		.panel.files-open {
			height: calc(100dvh - 88px);
			overflow: hidden;
		}
	}
</style>
