<script lang="ts">
	import { announcer } from '#lib/announce.svelte.ts';
</script>

<div class="sr-only" aria-live="polite" aria-atomic="true">{announcer.text}</div>
