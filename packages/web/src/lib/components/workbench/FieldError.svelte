<script lang="ts">
	import Icon from '../shell/Icon.svelte';

	interface Props {
		id: string;
		message: string | null;
	}

	let { id, message }: Props = $props();
</script>

<!-- The status region stays in the DOM so an error revealed after blur or idle is spoken once -->
<div role="status">
	{#if message}
		<p {id} class="text-danger mt-1.5 flex items-start gap-1.5 text-caption">
			<Icon name="warning" class="mt-0.5" />
			<span>{message}</span>
		</p>
	{/if}
</div>
