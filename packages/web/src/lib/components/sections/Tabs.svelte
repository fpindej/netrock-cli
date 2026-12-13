<script lang="ts">
	interface Tab {
		id: string;
		label: string;
	}

	interface Props {
		tabs: Tab[];
		selected: string;
		onselect: (id: string) => void;
		/** Prefix for tab and panel ids; must be unique on the page. */
		idPrefix: string;
		/** Accessible name of the tablist. */
		label: string;
	}

	let { tabs, selected, onselect, idPrefix, label }: Props = $props();

	let buttons: HTMLButtonElement[] = $state([]);

	/** Automatic activation: arrow keys, Home and End move focus and select. */
	function onkeydown(event: KeyboardEvent, index: number) {
		const last = tabs.length - 1;
		let next: number;
		if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
		else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = last;
		else return;
		event.preventDefault();
		const tab = tabs[next];
		if (!tab) return;
		onselect(tab.id);
		buttons[next]?.focus();
	}
</script>

<div role="tablist" aria-label={label} class="border-border-subtle flex gap-1 border-b">
	{#each tabs as tab, index (tab.id)}
		{@const active = tab.id === selected}
		<button
			bind:this={buttons[index]}
			type="button"
			role="tab"
			id="{idPrefix}-tab-{tab.id}"
			aria-selected={active}
			aria-controls="{idPrefix}-panel-{tab.id}"
			tabindex={active ? 0 : -1}
			onclick={() => onselect(tab.id)}
			onkeydown={(event) => onkeydown(event, index)}
			class="-mb-px inline-flex min-h-9 items-center border-b-2 px-3 font-mono text-sm transition-colors duration-(--duration-hover) pointer-coarse:min-h-11 {active
				? 'border-accent text-text forced-colors:border-[Highlight]'
				: 'text-text-muted hover:text-text border-transparent forced-colors:border-[Canvas]'}"
		>
			{tab.label}
		</button>
	{/each}
</div>
