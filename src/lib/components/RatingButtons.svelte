<script lang="ts">
	type Key = '1' | '2' | '3' | '4';
	let {
		intervals,
		disabled = false,
		onrate
	}: {
		intervals: Record<Key, string>;
		disabled?: boolean;
		onrate: (rating: 1 | 2 | 3 | 4) => void;
	} = $props();

	const buttons = [
		{ rating: 1, key: '1', label: 'Again', cls: 'border-again/30 text-again hover:bg-again/5' },
		{ rating: 2, key: '2', label: 'Hard', cls: 'border-hard/30 text-hard hover:bg-hard/5' },
		{ rating: 3, key: '3', label: 'Good', cls: 'border-good/30 text-good hover:bg-good/5' },
		{ rating: 4, key: '4', label: 'Easy', cls: 'border-easy/30 text-easy hover:bg-easy/5' }
	] as const;
</script>

<div class="grid grid-cols-4 gap-2 sm:gap-3" role="group" aria-label="How well did you remember?">
	{#each buttons as b (b.rating)}
		<button
			type="button"
			class="flex flex-col items-center rounded-xl border-2 bg-surface px-2 py-2.5 font-semibold transition-colors disabled:opacity-50 {b.cls}"
			{disabled}
			onclick={() => onrate(b.rating)}
			aria-keyshortcuts={b.key}
		>
			<span class="text-sm sm:text-base">{b.label}</span>
			<span class="text-xs font-medium text-muted tabular-nums">{intervals[b.key]}</span>
			<kbd class="mt-0.5 hidden font-sans text-[10px] text-muted/80 sm:block">{b.key}</kbd>
		</button>
	{/each}
</div>
