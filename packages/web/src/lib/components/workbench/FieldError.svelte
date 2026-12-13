<script lang="ts">
	import Icon from '../shell/Icon.svelte';

	interface Props {
		id: string;
		message: string | null;
	}

	let { id, message }: Props = $props();
</script>

<p {id} class="text-danger mt-1.5 flex items-start gap-1.5 text-caption" hidden={!message}>
	{#if message}
		<Icon name="warning" class="mt-0.5" />
		<span>{message}</span>
	{/if}
</p>
