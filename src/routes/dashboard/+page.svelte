<script lang="ts">
	import { resolve } from '$app/paths';
	import BarChart from '#lib/components/BarChart.svelte';
	import DueCounts from '#lib/components/DueCounts.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import StreakBadge from '#lib/components/StreakBadge.svelte';
	import { deckColorClass, percent, pluralize, shortDay } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const totalDue = $derived(data.due.new + data.due.learning + data.due.review);
	const firstDue = $derived(
		data.decks.find((d) => d.dueToday.new + d.dueToday.learning + d.dueToday.review > 0)
	);
	const goalMet = $derived(data.stats.today.reviews >= data.stats.today.goal);
</script>

<svelte:head><title>Today · RecallDeck</title></svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<p class="eyebrow">{data.dateLabel}</p>
		<h1 class="mt-1 text-3xl font-bold tracking-tight">{data.greeting}</h1>
	</div>
	{#if firstDue}
		<a
			class="btn btn-primary px-5 py-2.5 text-base"
			href={resolve('/study/[deckId]', { deckId: firstDue.id })}
		>
			Study {firstDue.name.split(' — ')[0]}
		</a>
	{/if}
</div>

<div class="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
	<section class="panel p-5 sm:p-6" aria-labelledby="due-heading">
		<div class="flex flex-wrap items-baseline justify-between gap-2">
			<h2 id="due-heading" class="text-lg font-semibold">Due today</h2>
			<p class="text-sm text-muted">
				{pluralize(totalDue, 'card')} across {pluralize(data.decks.length, 'deck')}
			</p>
		</div>

		{#if data.decks.length === 0}
			<div class="mt-5 rounded-xl border border-dashed border-line-strong p-8 text-center">
				<p class="font-semibold">No decks yet</p>
				<p class="mt-1 text-sm text-muted">
					Create a deck, add a few cards, and they’ll show up here when they’re due.
				</p>
				<a href={resolve('/decks')} class="btn btn-primary mt-4">Create your first deck</a>
			</div>
		{:else}
			<ul class="mt-3 divide-y divide-line">
				{#each data.decks as deck (deck.id)}
					{@const due = deck.dueToday.new + deck.dueToday.learning + deck.dueToday.review}
					<li class="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
						<span
							class="size-3 shrink-0 rounded-full {deckColorClass(deck.color)}"
							aria-hidden="true"
						></span>
						<div class="min-w-0 flex-1">
							<a
								href={resolve('/decks/[deckId]', { deckId: deck.id })}
								class="font-semibold hover:underline"
							>
								{deck.name}
							</a>
							<DueCounts counts={deck.dueToday} compact />
						</div>
						{#if due > 0}
							<a class="btn btn-primary" href={resolve('/study/[deckId]', { deckId: deck.id })}>
								Study
							</a>
						{:else}
							<span class="text-sm font-medium text-good">✓ Done</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<aside class="space-y-5">
		<section class="panel p-5" aria-label="Streak">
			<StreakBadge {...data.stats.streak} />
		</section>

		<section class="panel p-5" aria-labelledby="goal-heading">
			<div class="flex items-baseline justify-between">
				<h2 id="goal-heading" class="font-semibold">Daily goal</h2>
				<p class="text-sm tabular-nums">
					<strong data-testid="reviews-today">{data.stats.today.reviews}</strong>
					<span class="text-muted">/ {data.stats.today.goal} reviews</span>
				</p>
			</div>
			<div class="mt-3">
				<ProgressBar
					value={data.stats.today.reviews}
					max={data.stats.today.goal}
					label="Reviews today towards daily goal"
				/>
			</div>
			<p class="mt-2 text-sm text-muted">
				{goalMet
					? 'Goal reached. Anything more is a bonus.'
					: `${data.stats.today.goal - data.stats.today.reviews} to go.`}
				Retention this week: <strong class="text-ink">{percent(data.stats.retention.rate)}</strong>
			</p>
		</section>

		<section class="panel p-5" aria-labelledby="forecast-heading">
			<h2 id="forecast-heading" class="font-semibold">Coming up</h2>
			<p class="text-sm text-muted">Reviews due over the next 7 days</p>
			<div class="mt-3">
				<BarChart
					title="Reviews due per day for the next 7 days"
					data={data.stats.forecast.map((f) => ({
						label: shortDay(f.date).split(' ')[0],
						value: f.due,
						title: `${shortDay(f.date)}: ${f.due} due`
					}))}
					height={130}
					color="var(--color-state-review)"
					valueLabel="Due"
				/>
			</div>
		</section>
	</aside>
</div>
