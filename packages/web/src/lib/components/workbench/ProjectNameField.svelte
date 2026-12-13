<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { ProjectNames } from '@netrock/core';
	import FieldError from './FieldError.svelte';
	import { idleReveal } from './idleReveal.ts';
	import { FIELD } from './styles.ts';

	interface Props {
		value: string;
		/** Validation error; shown only when `showError` is true. */
		error: string | null;
		showError: boolean;
		names: ProjectNames;
		onchange: (value: string) => void;
		onreveal: () => void;
	}

	let { value, error, showError, names, onchange, onreveal }: Props = $props();

	const timing = idleReveal(() => onreveal());
	onDestroy(timing.destroy);

	let visibleError = $derived(showError ? error : null);
</script>

<div class="min-w-0">
	<label for="project-name" class="text-text block text-sm font-semibold">Project name</label>
	<input
		id="project-name"
		type="text"
		{value}
		autocomplete="off"
		spellcheck="false"
		autocapitalize="off"
		aria-invalid={visibleError ? 'true' : undefined}
		aria-describedby="project-name-hint project-name-help{visibleError
			? ' project-name-error'
			: ''}"
		class="{FIELD} mt-1.5"
		oninput={(event) => {
			onchange(event.currentTarget.value);
			timing.oninput();
		}}
		onblur={timing.onblur}
		onkeydown={(event) => {
			if (event.key === 'Enter') event.preventDefault();
		}}
	/>
	<p
		id="project-name-hint"
		class="text-text-muted mt-1.5 font-mono text-caption [overflow-wrap:anywhere]"
	>
		Namespace {names.pascalCase} / folder {names.kebabCase} / {names.kebabCase}.zip
	</p>
	<p id="project-name-help" class="text-text-muted mt-1 text-caption">
		Letters, digits, spaces, dots, hyphens or underscores. Starts with a letter. Up to 32
		characters.
	</p>
	<FieldError id="project-name-error" message={visibleError} />
</div>
