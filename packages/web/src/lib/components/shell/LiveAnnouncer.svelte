<script lang="ts">
	import { announcer } from '#lib/announce.svelte.ts';

	interface Props {
		/** Speaks only while the announcer's scope matches. */
		scope?: 'page' | 'dialog';
	}

	let { scope = 'page' }: Props = $props();
</script>

<div class="sr-only" aria-live="polite" aria-atomic="true">
	{announcer.scope === scope ? announcer.text : ''}
</div>
