<!-- @feature auth -->
<script lang="ts">
	import { RegisterForm } from '$lib/components/auth';
	import * as m from '$lib/paraglide/messages';
	// @feature captcha

	let { data } = $props();
	// @end
</script>

<svelte:head>
	<title>{m.meta_titleTemplate({ title: m.meta_register_title() })}</title>
	<meta name="description" content={m.meta_register_description()} />
</svelte:head>

<!-- @feature captcha -->
<RegisterForm turnstileSiteKey={data.turnstileSiteKey} />
<!-- @end -->
<!-- @feature !captcha -->
<RegisterForm />
<!-- @end -->
<!-- @end -->
