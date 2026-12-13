<script lang="ts">
	import { tweenNumber } from '#lib/motion.ts';

	interface Props {
		value: number;
	}

	let { value }: Props = $props();
	let el: HTMLSpanElement;
	let prev: number | null = null;

	$effect(() => {
		const target = value;
		if (!el) return;
		const from = prev ?? target;
		prev = target;
		return tweenNumber(from, target, (v) => {
			if (el) el.textContent = String(v);
		});
	});
</script>

<span bind:this={el}>{value}</span>
