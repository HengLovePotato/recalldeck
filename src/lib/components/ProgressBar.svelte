<script lang="ts">
	let { value, max, label }: { value: number; max: number; label: string } = $props();
	const pct = $derived(max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0);
</script>

<div>
	<div
		class="h-2.5 w-full overflow-hidden rounded-full bg-line"
		role="progressbar"
		aria-label={label}
		aria-valuemin={0}
		aria-valuemax={max}
		aria-valuenow={Math.min(value, max)}
	>
		<div
			class="h-full rounded-full transition-[width] {pct >= 100 ? 'bg-good' : 'bg-brand'}"
			style:width="{pct}%"
		></div>
	</div>
</div>
