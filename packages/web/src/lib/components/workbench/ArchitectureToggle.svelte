<script lang="ts">
	interface Props {
		/** True for API + SvelteKit frontend. */
		value: boolean;
		onchange: (frontend: boolean) => void;
	}

	let { value, onchange }: Props = $props();

	const options = [
		{
			frontend: true,
			title: 'API + SvelteKit frontend',
			text: 'Full reference client: sign-in, admin, settings. Keep it or replace it.'
		},
		{
			frontend: false,
			title: 'API only',
			text: 'Call it from anything: mobile, another SPA, other services.'
		}
	];
</script>

<fieldset class="min-w-0">
	<legend class="text-text text-h3 font-semibold">What are you building?</legend>
	<div class="mt-3 grid gap-3 sm:grid-cols-2">
		{#each options as option (option.title)}
			<label
				class="arch border-border-control hover:bg-raised relative flex min-h-16 min-w-0 cursor-pointer gap-3 rounded-card border p-4 transition-colors duration-(--duration-state)"
			>
				<input
					type="radio"
					name="architecture"
					value={option.frontend ? 'frontend' : 'api'}
					checked={value === option.frontend}
					class="sr-only"
					onchange={() => onchange(option.frontend)}
				/>
				<span
					aria-hidden="true"
					class="radio-dot border-border-control mt-0.5 size-4 shrink-0 rounded-full border-2"
				></span>
				<span class="min-w-0">
					<span class="text-text block text-[0.9375rem] font-semibold">{option.title}</span>
					<span class="text-text-secondary mt-1 block text-small">{option.text}</span>
				</span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	.arch:has(input:checked) {
		border-color: var(--color-accent);
		background-color: var(--color-accent-tint);
	}

	.arch:has(input:focus-visible) {
		outline: 2px solid var(--color-accent-hi);
		outline-offset: 2px;
	}

	.arch:has(input:checked) .radio-dot {
		border-color: var(--color-accent);
		border-width: 5px;
	}

	@media (forced-colors: active) {
		.arch {
			border-color: CanvasText;
		}

		.arch:has(input:checked) {
			border: 2px solid Highlight;
		}
	}
</style>
