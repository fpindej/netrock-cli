<script lang="ts">
	interface Props {
		/** Keep a Changelog section name, e.g. Added. */
		title: string;
	}

	let { title }: Props = $props();

	const TONES: Record<string, string> = {
		added: 'border-success text-success',
		changed: 'border-info text-info',
		fixed: 'border-warning text-warning'
	};

	const tone = $derived(TONES[title.toLowerCase()] ?? 'border-border-control text-text-secondary');
</script>

<span
	class="inline-flex items-center rounded-control border px-2 py-0.5 font-mono text-label uppercase {tone}"
	>{title}</span
>
