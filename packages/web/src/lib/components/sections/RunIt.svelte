<script lang="ts">
	import { getNextSteps } from '@netrock/core';
	import { stats } from 'virtual:stats';
	import { config } from '#lib/state/config.svelte.ts';
	import NextSteps from './NextSteps.svelte';
	import SetupReceipt from './SetupReceipt.svelte';

	let steps = $derived(
		getNextSteps({
			names: config.names,
			ports: config.ports,
			features: config.resolved,
			superuserEmail: config.superuser.email
		})
	);
</script>

<section id="run" aria-labelledby="run-title" class="py-16 md:py-24">
	<div class="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
		<h2 id="run-title" class="text-h2 text-text max-w-[30ch]">
			From ZIP to running app in three commands
		</h2>
		<div class="mt-8 grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-8">
			<div class="min-w-0 lg:col-span-7">
				<NextSteps {steps} variant="section" idPrefix="run-os" />
			</div>
			<div class="min-w-0 lg:col-span-5">
				<SetupReceipt pascal={config.names.pascalCase} steps={stats.setupSteps} />
			</div>
		</div>
	</div>
</section>
