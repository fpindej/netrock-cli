<script lang="ts">
	import '../app.css';
	import { goto } from '$app/navigation';
	import { setUrlWriter } from '#lib/urlState.ts';

	interface Props {
		children: import('svelte').Snippet;
	}

	let { children }: Props = $props();

	// Generator state goes into the address bar as a shallow replace, so the router stays in sync
	setUrlWriter((url) => {
		goto(url, { shallow: true, replace: true }).catch(() => history.replaceState(history.state, '', url));
	});
</script>

{@render children()}
