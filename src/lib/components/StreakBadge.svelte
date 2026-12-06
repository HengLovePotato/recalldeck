<script lang="ts">
	let {
		current,
		longest,
		studiedToday,
		atRisk
	}: { current: number; longest: number; studiedToday: boolean; atRisk: boolean } = $props();

	const message = $derived(
		current === 0
			? 'Study today to start a streak.'
			: studiedToday
				? 'Done for today — nice.'
				: atRisk
					? 'Review a card today to keep it going.'
					: ''
	);
</script>

<div class="flex items-center gap-4">
	<div
		class="flex size-14 shrink-0 items-center justify-center rounded-2xl {current > 0
			? 'bg-flame-soft text-flame'
			: 'bg-paper text-muted'}"
		aria-hidden="true"
	>
		<svg viewBox="0 0 24 24" class="size-8" fill="currentColor">
			<path
				d="M12 2.5c.4 3-1.2 4.6-2.7 6.2C7.8 10.3 6.5 12 6.5 14.6A5.5 5.5 0 0 0 12 20a5.5 5.5 0 0 0 5.5-5.4c0-2-.8-3.6-2-5-.3 1.4-1 2.4-2 2.9.6-3.2-.2-7.1-1.5-10Z"
			/>
		</svg>
	</div>
	<div>
		<p class="text-2xl leading-tight font-bold text-ink">
			<span data-testid="streak-current">{current}</span>
			<span class="text-base font-semibold">day{current === 1 ? '' : 's'} streak</span>
		</p>
		<p class="text-sm text-muted">
			Longest: {longest} day{longest === 1 ? '' : 's'}{#if message}<span
					class="block {atRisk ? 'font-medium text-flame' : ''}"
				>
					{message}
				</span>{/if}
		</p>
	</div>
</div>
