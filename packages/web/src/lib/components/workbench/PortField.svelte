<script lang="ts">
	import { onDestroy } from 'svelte';
	import FieldError from './FieldError.svelte';
	import { idleReveal } from './idleReveal.ts';
	import { FIELD } from './styles.ts';

	interface Props {
		value: string;
		error: string | null;
		showError: boolean;
		/** The base port in effect (the default while the input is invalid). */
		base: number;
		onchange: (value: string) => void;
		onreveal: () => void;
	}

	let { value, error, showError, base, onchange, onreveal }: Props = $props();

	const timing = idleReveal(() => onreveal());
	onDestroy(timing.destroy);

	let visibleError = $derived(showError ? error : null);
</script>

<div class="min-w-0">
	<label for="base-port" class="text-text block text-sm font-semibold">Base port</label>
	<input
		id="base-port"
		type="text"
		inputmode="numeric"
		pattern="[0-9]*"
		autocomplete="off"
		{value}
		aria-invalid={visibleError ? 'true' : undefined}
		aria-describedby="base-port-hint{visibleError ? ' base-port-error' : ''}"
		class="{FIELD} mt-1.5 max-w-40 tabular-nums"
		oninput={(event) => {
			onchange(event.currentTarget.value);
			timing.oninput();
		}}
		onblur={timing.onblur}
		onkeydown={(event) => {
			if (event.key === 'Enter') event.preventDefault();
		}}
	/>
	<p id="base-port-hint" class="text-text-muted mt-1.5 text-caption tabular-nums">
		Uses {base} to {base + 10}. Run projects side by side by giving each its own base.
	</p>
	<FieldError id="base-port-error" message={visibleError} />
</div>
