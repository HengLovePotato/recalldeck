<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import DeckFields from '#lib/components/DeckFields.svelte';
	import DueCounts from '#lib/components/DueCounts.svelte';
	import { deckColorClass, pluralize } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let showForm = $state(false);
	const open = $derived(showForm || data.decks.length === 0 || form?.form === 'create');
	const errors: Record<string, string> = $derived(form?.errors ?? {});
</script>

<svelte:head><title>Decks · RecallDeck</title></svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<h1 class="text-3xl font-bold tracking-tight">Your decks</h1>
		<p class="mt-1 text-muted">
			{pluralize(data.decks.length, 'deck')} · {pluralize(
				data.decks.reduce((n, d) => n + d.counts.total, 0),
				'card'
			)}
		</p>
	</div>
	{#if !open}
		<button class="btn btn-primary" type="button" onclick={() => (showForm = true)}>
			New deck
		</button>
	{/if}
</div>

{#if data.welcome}
	<p class="mt-5 rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand" role="status">
		Welcome to RecallDeck! Create a deck below, then add cards by hand or import a CSV.
	</p>
{/if}

{#if open}
	<form method="POST" action="?/create" class="panel mt-6 p-5 sm:p-6" use:enhance novalidate>
		<h2 class="mb-4 text-lg font-semibold">New deck</h2>
		{#if form?.message && !Object.keys(errors).length}
			<p class="mb-4 rounded-lg bg-again/5 px-3 py-2 text-sm text-again" role="alert">
				{form.message}
			</p>
		{/if}
		<DeckFields values={(form?.values ?? {}) as Record<string, string>} {errors} idPrefix="new" />
		<div class="mt-5 flex gap-2">
			<button class="btn btn-primary" type="submit">Create deck</button>
			{#if data.decks.length > 0}
				<button class="btn btn-ghost" type="button" onclick={() => (showForm = false)}>
					Cancel
				</button>
			{/if}
		</div>
	</form>
{/if}

{#if data.decks.length > 0}
	<ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		{#each data.decks as deck (deck.id)}
			{@const due =
				deck.counts.dueToday.new + deck.counts.dueToday.learning + deck.counts.dueToday.review}
			<li class="panel flex flex-col overflow-hidden">
				<div class="h-1.5 {deckColorClass(deck.color)}" aria-hidden="true"></div>
				<div class="flex flex-1 flex-col p-5">
					<h2 class="text-lg leading-snug font-semibold">
						<a href={resolve('/decks/[deckId]', { deckId: deck.id })} class="hover:underline">
							{deck.name}
						</a>
					</h2>
					{#if deck.description}
						<p class="mt-1 line-clamp-2 text-sm text-muted">{deck.description}</p>
					{/if}
					<dl class="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-muted">
						<div class="rounded-lg bg-paper py-2">
							<dt>Cards</dt>
							<dd class="text-base font-bold text-ink tabular-nums">{deck.counts.total}</dd>
						</div>
						<div class="rounded-lg bg-paper py-2">
							<dt>Unseen</dt>
							<dd class="text-base font-bold text-state-new tabular-nums">{deck.counts.new}</dd>
						</div>
						<div class="rounded-lg bg-paper py-2">
							<dt>Suspended</dt>
							<dd class="text-base font-bold text-ink tabular-nums">{deck.counts.suspended}</dd>
						</div>
					</dl>
					<div class="mt-4 flex flex-1 items-end justify-between gap-2">
						<DueCounts counts={deck.counts.dueToday} compact />
						{#if due > 0}
							<a
								class="btn btn-primary shrink-0"
								href={resolve('/study/[deckId]', { deckId: deck.id })}
							>
								Study
							</a>
						{/if}
					</div>
				</div>
			</li>
		{/each}
	</ul>
{/if}
