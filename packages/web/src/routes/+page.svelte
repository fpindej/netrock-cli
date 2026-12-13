<script lang="ts">
	import { stats } from 'virtual:stats';
	import Hero from '#lib/components/workbench/Hero.svelte';
	import Workbench from '#lib/components/workbench/Workbench.svelte';
</script>

<svelte:head>
	<title>netrock - .NET 10 project generator for NETrock</title>
	<meta
		name="description"
		content="Generate a production-ready .NET 10 Clean Architecture API with an optional SvelteKit frontend. Pick features, name it, download a ZIP built in your browser."
	/>
</svelte:head>

<Hero netrockVersion={stats.netrockVersion} />
<Workbench />
