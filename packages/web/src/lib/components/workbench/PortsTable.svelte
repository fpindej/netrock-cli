<script lang="ts">
	import type { FeatureId, ProjectPorts } from '@netrock/core';

	interface Props {
		ports: ProjectPorts;
		features: Set<FeatureId>;
	}

	let { ports, features }: Props = $props();

	let rows = $derived(
		[
			features.has('frontend') && { label: 'Frontend', port: ports.frontend },
			{ label: 'Aspire dashboard', port: ports.dashboard },
			{ label: 'API (Scalar at /scalar)', port: ports.api },
			{ label: 'pgAdmin', port: ports.pgAdmin },
			{ label: 'PostgreSQL', port: ports.postgres },
			features.has('file-storage') && { label: 'RustFS', port: ports.storage },
			features.has('file-storage') && { label: 'RustFS console', port: ports.storageConsole },
			features.has('email') && { label: 'MailPit SMTP', port: ports.mailpitSmtp },
			features.has('email') && { label: 'MailPit UI', port: ports.mailpit },
			{ label: 'OTLP', port: ports.otlp },
			{ label: 'Aspire resource service', port: ports.resourceService }
		].filter((row): row is { label: string; port: number } => Boolean(row))
	);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="overflow-x-auto" role="region" aria-label="Local ports" tabindex="0">
	<table class="w-full border-collapse text-caption">
		<caption class="text-text-muted pb-2 text-left font-mono text-label uppercase"
			>Local ports</caption
		>
		<thead class="sr-only">
			<tr>
				<th scope="col">Service</th>
				<th scope="col">Port</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as row (row.label)}
				<tr class="border-border-subtle border-t">
					<th scope="row" class="text-text-secondary py-1 pr-3 text-left font-normal">
						{row.label}
					</th>
					<td class="text-text py-1 text-right font-mono tabular-nums">{row.port}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
