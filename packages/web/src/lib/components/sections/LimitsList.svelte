<script lang="ts">
	import { stats } from 'virtual:stats';
	import Icon from '#lib/components/shell/Icon.svelte';

	/** From "What You Still Own" in the NETrock security docs. */
	const LIMITS: { term: string; detail: string }[] = [
		{
			term: 'Data Protection keys',
			detail: 'Stored unencrypted in the database. Encrypt them or restrict read access.'
		},
		{
			term: 'More than one API instance',
			detail:
				'Each process caches the security stamp for up to 5 minutes, so another instance can accept a revoked token for that long.'
		},
		{
			term: 'OAuth state',
			detail:
				'Marked used before the code exchange; this narrows but does not close a race between two simultaneous callbacks.'
		},
		{
			term: 'Queued emails',
			detail:
				'With email and jobs on, rendered emails, reset links included, sit in the database as job payloads until the jobs expire.'
		}
	];

	const docsUrl = `https://github.com/fpindej/netrock/blob/v${stats.netrockVersion}/docs/security.md`;
</script>

<div class="min-w-0">
	<h3 data-reveal class="text-h3 text-text">What you still own</h3>
	<p data-reveal class="text-text-secondary mt-2 max-w-[68ch]">
		Secure defaults with honest limits, from the NETrock security docs.
	</p>
	<dl class="mt-6 grid min-w-0 gap-x-8 gap-y-5 md:grid-cols-2">
		{#each LIMITS as limit (limit.term)}
			<div data-reveal class="border-border-control min-w-0 border-l-2 pl-4">
				<dt class="text-text font-semibold">{limit.term}</dt>
				<dd class="text-small text-text-secondary mt-1">{limit.detail}</dd>
			</div>
		{/each}
	</dl>
	<a
		href={docsUrl}
		rel="noreferrer"
		class="text-accent-text mt-6 inline-flex min-h-8 items-center gap-1.5 underline-offset-2 hover:underline focus-visible:underline pointer-coarse:min-h-11"
	>
		Read the security docs
		<Icon name="external" />
	</a>
</div>
