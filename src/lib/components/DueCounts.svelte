<script lang="ts">
	interface Counts {
		new: number;
		learning: number;
		review: number;
	}
	let { counts, compact = false }: { counts: Counts; compact?: boolean } = $props();

	const total = $derived(counts.new + counts.learning + counts.review);
	const items = $derived([
		{ key: 'new', label: 'new', value: counts.new, cls: 'text-state-new' },
		{ key: 'learning', label: 'learning', value: counts.learning, cls: 'text-state-learning' },
		{ key: 'review', label: 'to review', value: counts.review, cls: 'text-state-review' }
	]);
</script>

<p
	class="flex flex-wrap items-baseline gap-x-3 gap-y-1 {compact ? 'text-sm' : 'text-base'}"
	aria-label="{counts.new} new, {counts.learning} learning, {counts.review} to review"
>
	{#if total === 0}
		<span class="text-muted">Nothing due</span>
	{:else}
		{#each items as item (item.key)}
			<span class="whitespace-nowrap" data-count={item.key}>
				<strong class="font-bold tabular-nums {item.cls}">{item.value}</strong>
				<span class="text-muted">{item.label}</span>
			</span>
		{/each}
	{/if}
</p>
