<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { config } from '#lib/state/config.svelte.ts';
	import { engine } from '#lib/state/engine.svelte.ts';
	import { decodeConfig, encodeConfig, writeUrl } from '#lib/urlState.ts';
	import FeatureColumn from './FeatureColumn.svelte';
	import FilesDialog from './FilesDialog.svelte';
	import { formatBytes } from './format.ts';
	import MobileActionBar from './MobileActionBar.svelte';
	import ProjectPanel from './ProjectPanel.svelte';
	import { workbench } from './workbench.svelte.ts';

	/** Fallback warm-up delay where requestIdleCallback is missing. */
	const IDLE_FALLBACK_MS = 1500;
	const IDLE_TIMEOUT_MS = 2000;

	let section = $state<HTMLElement>();
	/** The panel's Download button has scrolled above the viewport. */
	let downloadPassed = $state(false);
	let shortViewport = $state(false);
	let keyboardOpen = $state(false);

	let barVisible = $derived(
		workbench.hydrated &&
			!workbench.wide &&
			downloadPassed &&
			!shortViewport &&
			!keyboardOpen &&
			!workbench.filesOpen
	);

	// Share link and engine follow the configuration only after the link is applied
	$effect(() => {
		if (!workbench.hydrated) return;
		const qs = encodeConfig(config.config);
		untrack(() => writeUrl(qs));
	});

	$effect(() => {
		if (!workbench.hydrated) return;
		const plain = config.plain;
		untrack(() => workbench.requestList(plain));
	});

	$effect(() => {
		const result = engine.result;
		if (result) untrack(() => workbench.onResult(result));
	});

	$effect(() => {
		const status = engine.status;
		untrack(() => workbench.onEngineStatus(status));
	});

	$effect(() => {
		void config.nameError;
		void config.portError;
		void config.superuserErrors;
		void config.resolved;
		untrack(() => workbench.refreshBlock());
	});

	$effect(() => {
		document.documentElement.style.scrollPaddingBottom = barVisible ? '88px' : '';
	});

	function focusName() {
		requestAnimationFrame(() => document.getElementById('project-name')?.focus());
	}

	onMount(() => {
		const { config: linked, notice } = decodeConfig(location.search);
		config.load(linked);
		workbench.notice = notice;
		workbench.hydrated = true;

		const cleanups: (() => void)[] = [];
		const listen = <K extends keyof WindowEventMap>(
			target: Window,
			type: K,
			handler: (event: WindowEventMap[K]) => void
		) => {
			target.addEventListener(type, handler);
			cleanups.push(() => target.removeEventListener(type, handler));
		};

		// Layout shape and short viewports
		const wideQuery = matchMedia('(min-width: 1024px)');
		const shortQuery = matchMedia('(max-height: 479px)');
		const syncMedia = () => {
			workbench.wide = wideQuery.matches;
			shortViewport = shortQuery.matches;
			if (workbench.wide) workbench.filesOpen = false;
		};
		syncMedia();
		wideQuery.addEventListener('change', syncMedia);
		shortQuery.addEventListener('change', syncMedia);
		cleanups.push(() => {
			wideQuery.removeEventListener('change', syncMedia);
			shortQuery.removeEventListener('change', syncMedia);
		});

		// Engine warm-up: idle time or the first intent inside the generator, whichever is first
		const start = () => engine.start();
		if ('requestIdleCallback' in window) {
			const handle = requestIdleCallback(start, { timeout: IDLE_TIMEOUT_MS });
			cleanups.push(() => cancelIdleCallback(handle));
		} else {
			const handle = setTimeout(start, IDLE_FALLBACK_MS);
			cleanups.push(() => clearTimeout(handle));
		}
		section?.addEventListener('pointerdown', start, { once: true });
		section?.addEventListener('focusin', start, { once: true });

		// Mobile bar: shown once the panel's Download button scrolls above the viewport.
		// A scroll check, not an IntersectionObserver: a jump past the button (anchor
		// links, Page Down) never intersects it, so an observer would miss it.
		const download = document.getElementById('download');
		let frame = 0;
		const checkDownload = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				downloadPassed = download ? download.getBoundingClientRect().bottom < 0 : false;
			});
		};
		checkDownload();
		listen(window, 'scroll', checkDownload);
		listen(window, 'resize', checkDownload);
		cleanups.push(() => cancelAnimationFrame(frame));

		// Virtual keyboard: the visual viewport shrinks well below the layout viewport
		const viewport = window.visualViewport;
		if (viewport) {
			const onResize = () => {
				keyboardOpen = viewport.height < window.innerHeight * 0.75;
			};
			viewport.addEventListener('resize', onResize);
			cleanups.push(() => viewport.removeEventListener('resize', onResize));
		}

		// Links to #configure land on the name field
		if (location.hash === '#configure') focusName();
		listen(window, 'hashchange', () => {
			if (location.hash === '#configure') focusName();
		});
		const onClick = (event: MouseEvent) => {
			const link = (event.target as HTMLElement).closest('a');
			if (link?.hash === '#configure' && link.pathname === location.pathname) focusName();
		};
		document.addEventListener('click', onClick);
		cleanups.push(() => document.removeEventListener('click', onClick));

		return () => {
			for (const cleanup of cleanups) cleanup();
			document.documentElement.style.scrollPaddingBottom = '';
		};
	});
</script>

<section
	bind:this={section}
	id="configure"
	aria-labelledby="configure-title"
	class="workbench mx-auto max-w-[1440px] px-4 pt-4 pb-16 sm:px-6 lg:px-8 lg:pt-6 lg:pb-24"
>
	<h2 id="configure-title" class="sr-only">Generator</h2>
	<div class="grid gap-10 lg:grid-cols-12 lg:gap-8">
		<!-- The cell stretches to the feature column's height so the panel can stick inside it -->
		<div class="min-w-0 lg:col-span-5">
			<ProjectPanel />
		</div>
		<div class="min-w-0 lg:col-span-7">
			<FeatureColumn />
		</div>
	</div>
	<FilesDialog
		open={workbench.filesOpen && !workbench.wide}
		onclose={() => (workbench.filesOpen = false)}
	/>
	<MobileActionBar
		visible={barVisible}
		label={workbench.presetLabel}
		files={workbench.filesText}
		kebab={config.names.kebabCase}
		state={workbench.hydrated ? engine.downloadState : 'loading'}
		size={engine.lastZipBytes === null ? undefined : formatBytes(engine.lastZipBytes)}
		ondownload={() => workbench.download()}
	/>
</section>

<style>
	.workbench {
		scroll-margin-top: 64px;
	}

	.workbench :global(input),
	.workbench :global(button) {
		scroll-margin-block: 96px;
	}
</style>
