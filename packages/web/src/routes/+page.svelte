<script lang="ts">
	import { stats } from 'virtual:stats';
	import Seo from '#lib/seo/Seo.svelte';
	import { pageMeta, webApplicationJsonLd } from '#lib/seo/site.ts';
	import FaqTeaser from '#lib/components/sections/FaqTeaser.svelte';
	import FitAndLimits from '#lib/components/sections/FitAndLimits.svelte';
	import HomeClosingBand from '#lib/components/sections/HomeClosingBand.svelte';
	import HowItFits from '#lib/components/sections/HowItFits.svelte';
	import LatestRelease from '#lib/components/sections/LatestRelease.svelte';
	import RunIt from '#lib/components/sections/RunIt.svelte';
	import WhatIsInside from '#lib/components/sections/WhatIsInside.svelte';
	import Hero from '#lib/components/workbench/Hero.svelte';
	import Workbench from '#lib/components/workbench/Workbench.svelte';

	interface Props {
		data: import('./$types').PageData;
	}

	let { data }: Props = $props();
</script>

<Seo
	title={pageMeta.home.title}
	description={pageMeta.home.description}
	canonical={pageMeta.home.canonical}
	feed
	jsonLd={webApplicationJsonLd(stats.siteVersion)}
/>

<Hero netrockVersion={stats.netrockVersion} />
<Workbench />
<RunIt />
<WhatIsInside />
<HowItFits />
<FitAndLimits />
<FaqTeaser />
<LatestRelease release={data.latestRelease} />
<HomeClosingBand />
