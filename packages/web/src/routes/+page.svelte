<script lang="ts">
	import { stats } from 'virtual:stats';
	import FitAndLimits from '#lib/components/sections/FitAndLimits.svelte';
	import HomeClosingBand from '#lib/components/sections/HomeClosingBand.svelte';
	import HowItFits from '#lib/components/sections/HowItFits.svelte';
	import RunIt from '#lib/components/sections/RunIt.svelte';
	import WhatIsInside from '#lib/components/sections/WhatIsInside.svelte';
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
<RunIt />
<WhatIsInside />
<HowItFits />
<FitAndLimits />
<HomeClosingBand />
