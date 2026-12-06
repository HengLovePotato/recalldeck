<script lang="ts">
	import BarChart from '#lib/components/BarChart.svelte';
	import StreakBadge from '#lib/components/StreakBadge.svelte';
	import { dayMonth, percent, pluralize, shortDay } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const s = $derived(data.stats);
	const totalInWindow = $derived(s.days.reduce((n, d) => n + d.reviews, 0));
	const studiedDays = $derived(s.days.filter((d) => d.reviews > 0).length);
	const minutesInWindow = $derived(s.days.reduce((n, d) => n + d.minutes, 0));
	const labelEvery = $derived(data.days <= 7 ? 1 : data.days <= 30 ? 5 : 15);

	const segments = $derived([
		{ key: 'new', label: 'New', value: s.cards.new, cls: 'bg-state-new' },
		{ key: 'learning', label: 'Learning', value: s.cards.learning, cls: 'bg-state-learning' },
		{ key: 'young', label: 'Young (< 21 days)', value: s.cards.young, cls: 'bg-[#6cc59a]' },
		{ key: 'mature', label: 'Mature (≥ 21 days)', value: s.cards.mature, cls: 'bg-state-review' },
		{ key: 'suspended', label: 'Suspended', value: s.cards.suspended, cls: 'bg-[#b8bfcc]' }
	]);
	const cardTotal = $derived(Math.max(1, s.cards.total));
</script>

<svelte:head><title>Stats · RecallDeck</title></svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<h1 class="text-3xl font-bold tracking-tight">Your progress</h1>
		<p class="mt-1 text-muted">Days are counted in {s.timezone}.</p>
	</div>
	<form method="GET" class="flex flex-wrap gap-2" data-sveltekit-reset="false">
		<label class="sr-only" for="deck">Deck</label>
		<select
			class="input w-auto"
			id="deck"
			name="deck"
			value={data.deckId}
			onchange={(e) => e.currentTarget.form?.requestSubmit()}
		>
			<option value="">All decks</option>
			{#each data.decks as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
		</select>
		<label class="sr-only" for="days">Range</label>
		<select
			class="input w-auto"
			id="days"
			name="days"
			value={String(data.days)}
			onchange={(e) => e.currentTarget.form?.requestSubmit()}
		>
			{#each data.ranges as r (r)}<option value={String(r)}>Last {r} days</option>{/each}
		</select>
		<noscript><button class="btn btn-secondary" type="submit">Apply</button></noscript>
	</form>
</div>

<section class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Summary">
	<div class="panel p-5 sm:col-span-2 lg:col-span-1">
		<StreakBadge {...s.streak} />
	</div>
	<div class="panel p-5">
		<p class="eyebrow">Reviews</p>
		<p class="mt-1 text-3xl font-bold tabular-nums">{totalInWindow.toLocaleString('en')}</p>
		<p class="text-sm text-muted">on {pluralize(studiedDays, 'day')} · {minutesInWindow} min</p>
	</div>
	<div class="panel p-5">
		<p class="eyebrow">Retention</p>
		<p class="mt-1 text-3xl font-bold tabular-nums" data-testid="retention">
			{percent(s.retention.rate)}
		</p>
		<p class="text-sm text-muted">
			{s.retention.passed} of {s.retention.answered} reviews of learned cards passed
		</p>
	</div>
	<div class="panel p-5">
		<p class="eyebrow">All time</p>
		<p class="mt-1 text-3xl font-bold tabular-nums">{s.totals.reviews.toLocaleString('en')}</p>
		<p class="text-sm text-muted">reviews · {s.totals.minutes} min studied</p>
	</div>
</section>

<section class="panel mt-5 p-5 sm:p-6" aria-labelledby="daily-heading">
	<div class="flex flex-wrap items-baseline justify-between gap-2">
		<h2 id="daily-heading" class="font-semibold">Reviews per day</h2>
		<p class="flex items-center gap-3 text-xs text-muted">
			<span class="inline-flex items-center gap-1">
				<span class="size-2.5 rounded-sm bg-brand"></span> remembered
			</span>
			<span class="inline-flex items-center gap-1">
				<span class="size-2.5 rounded-sm bg-[#b9c0e6]"></span> forgot (Again)
			</span>
		</p>
	</div>
	<div class="mt-4">
		<BarChart
			title="Reviews per day, last {data.days} days"
			data={s.days.map((d) => ({
				label: data.days <= 7 ? shortDay(d.date) : dayMonth(d.date),
				value: d.reviews,
				part: d.correct,
				title: `${dayMonth(d.date)}: ${d.reviews} reviews, ${d.correct} remembered`
			}))}
			{labelEvery}
			height={180}
			partColor="#b9c0e6"
			valueLabel="Reviews"
			partLabel="Remembered"
		/>
	</div>
</section>

<div class="mt-5 grid gap-5 lg:grid-cols-2">
	<section class="panel p-5 sm:p-6" aria-labelledby="forecast-heading">
		<h2 id="forecast-heading" class="font-semibold">Forecast</h2>
		<p class="text-sm text-muted">Reviews coming due (overdue cards count today)</p>
		<div class="mt-4">
			<BarChart
				title="Reviews due per day for the next 7 days"
				data={s.forecast.map((f) => ({ label: shortDay(f.date), value: f.due }))}
				color="var(--color-state-review)"
				height={150}
				valueLabel="Due"
			/>
		</div>
	</section>

	<section class="panel p-5 sm:p-6" aria-labelledby="cards-heading">
		<h2 id="cards-heading" class="font-semibold">Card maturity</h2>
		<p class="text-sm text-muted">
			{pluralize(s.cards.total, 'card')} in {data.deckId ? 'this deck' : 'all decks'}
		</p>
		<div
			class="mt-5 flex h-4 w-full overflow-hidden rounded-full"
			role="img"
			aria-label="Card maturity breakdown"
		>
			{#each segments as seg (seg.key)}
				{#if seg.value > 0}
					<div
						class={seg.cls}
						style:width="{(seg.value / cardTotal) * 100}%"
						title="{seg.label}: {seg.value}"
					></div>
				{/if}
			{/each}
		</div>
		<ul class="mt-4 grid grid-cols-2 gap-2 text-sm">
			{#each segments as seg (seg.key)}
				<li class="flex items-center gap-2">
					<span class="size-3 rounded-sm {seg.cls}" aria-hidden="true"></span>
					<span class="text-muted">{seg.label}</span>
					<strong class="ml-auto tabular-nums">{seg.value}</strong>
				</li>
			{/each}
		</ul>
	</section>
</div>
