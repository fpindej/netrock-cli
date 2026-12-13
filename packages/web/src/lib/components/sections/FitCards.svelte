<script lang="ts">
	import Icon from '#lib/components/shell/Icon.svelte';
</script>

<div class="grid min-w-0 gap-4 md:grid-cols-2">
	<article
		data-reveal
		aria-labelledby="fit-good"
		class="border-border-subtle bg-surface min-w-0 rounded-card border p-5"
	>
		<h3 id="fit-good" class="text-h3 text-text inline-flex items-center gap-2">
			<Icon name="check" size={20} class="text-success" />
			Good fit
		</h3>
		<p class="text-text-secondary mt-3">
			You are starting an API-first .NET product on PostgreSQL and want to skip building the common
			foundation. You want to own every line after download.
		</p>
	</article>
	<article
		data-reveal
		aria-labelledby="fit-not"
		class="border-border-subtle bg-surface min-w-0 rounded-card border p-5"
	>
		<h3 id="fit-not" class="text-h3 text-text inline-flex items-center gap-2">
			<Icon name="close" size={20} class="text-danger" />
			Not a fit
		</h3>
		<p class="text-text-secondary mt-3">
			You need a database other than PostgreSQL, microservices, a frontend other than SvelteKit
			without replacing it yourself, or multiple tenants today. Roles already carry Tenant and
			Platform scopes; multitenancy is planned upstream.
		</p>
	</article>
</div>
