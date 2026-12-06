<script lang="ts">
	import { resolve } from '$app/paths';
	import DueCounts from '#lib/components/DueCounts.svelte';
	import Flashcard from '#lib/components/Flashcard.svelte';
	import RatingButtons from '#lib/components/RatingButtons.svelte';
	import { deckColorClass, percent, pluralize, relativeDue } from '#lib/format.ts';
	import { fetchStudyState, submitReview, type StudyStateView } from '#lib/study-client.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Local copy of the server state; the API returns the next state after every answer.
	// svelte-ignore state_referenced_locally
	let study = $state<StudyStateView>(data.study);
	let revealed = $state(false);
	let busy = $state(false);
	let errorMessage = $state('');
	let shownAt = $state(performance.now());
	let answered = $state(0);
	let passed = $state(0);
	let revealButton: HTMLButtonElement | undefined = $state();

	const card = $derived(study.card);

	function reveal() {
		if (!card || revealed) return;
		revealed = true;
	}

	async function rate(rating: 1 | 2 | 3 | 4) {
		if (!card || !revealed || busy) return;
		busy = true;
		errorMessage = '';
		try {
			const res = await submitReview(card.id, rating, performance.now() - shownAt);
			answered++;
			if (rating > 1) passed++;
			study = res.study;
			revealed = false;
			shownAt = performance.now();
			queueMicrotask(() => revealButton?.focus());
		} catch (err) {
			errorMessage = err instanceof Error ? err.message : 'Could not save your answer';
		} finally {
			busy = false;
		}
	}

	async function refresh() {
		busy = true;
		try {
			study = await fetchStudyState(study.deck.id);
			shownAt = performance.now();
		} catch (err) {
			errorMessage = err instanceof Error ? err.message : 'Could not load the next card';
		} finally {
			busy = false;
		}
	}

	function onKeydown(event: KeyboardEvent) {
		const target = event.target as HTMLElement | null;
		if (target?.closest('input, textarea, select, [contenteditable]')) return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (!revealed && (event.key === ' ' || event.key === 'Enter')) {
			event.preventDefault();
			reveal();
		} else if (revealed && ['1', '2', '3', '4'].includes(event.key)) {
			event.preventDefault();
			void rate(Number(event.key) as 1 | 2 | 3 | 4);
		} else if (revealed && event.key === ' ') {
			event.preventDefault();
			void rate(3);
		}
	}
</script>

<svelte:head><title>Study · {study.deck.name} · RecallDeck</title></svelte:head>
<svelte:window onkeydown={onKeydown} />

<div class="flex items-center justify-between gap-3">
	<a href={resolve('/decks/[deckId]', { deckId: study.deck.id })} class="btn btn-ghost -ml-3">
		← <span class="sr-only sm:not-sr-only">{study.deck.name}</span><span class="sm:hidden">
			Back
		</span>
	</a>
	<DueCounts counts={study.counts} compact />
</div>

{#if errorMessage}
	<p class="mt-4 rounded-lg bg-again/5 px-4 py-3 text-sm text-again" role="alert">{errorMessage}</p>
{/if}

{#if card}
	<div class="mt-4">
		<Flashcard
			front={card.front}
			back={card.back}
			{revealed}
			state={card.state}
			tags={card.tags}
			accent={deckColorClass(study.deck.color)}
		/>
	</div>

	<div class="mt-5 min-h-24">
		{#if revealed}
			<RatingButtons intervals={card.intervals} disabled={busy} onrate={rate} />
			<p class="mt-3 hidden text-center text-xs text-muted sm:block">
				Keys 1–4 to answer · Space for Good
			</p>
		{:else}
			<button
				bind:this={revealButton}
				type="button"
				class="btn btn-primary w-full py-3.5 text-base"
				onclick={reveal}
			>
				Show answer
			</button>
			<p class="mt-3 hidden text-center text-xs text-muted sm:block">Press Space to reveal</p>
		{/if}
	</div>
{:else}
	<section class="panel mt-6 p-8 text-center" aria-live="polite">
		<p class="text-4xl" aria-hidden="true">🎉</p>
		<h1 class="mt-3 text-2xl font-bold">
			{study.nextLearningDueAt ? 'Nearly there' : 'All done for today'}
		</h1>
		{#if answered > 0}
			<p class="mt-2 text-muted">
				You answered {pluralize(answered, 'card')} this session — {percent(passed / answered)} remembered.
			</p>
		{:else}
			<p class="mt-2 text-muted">Nothing is due in this deck right now.</p>
		{/if}
		{#if study.nextLearningDueAt}
			<p class="mt-2">A card you’re learning comes back {relativeDue(study.nextLearningDueAt)}.</p>
			<button class="btn btn-secondary mt-4" type="button" onclick={refresh} disabled={busy}>
				Check again
			</button>
		{/if}
		<div class="mt-6 flex flex-wrap justify-center gap-2">
			<a class="btn btn-primary" href={resolve('/dashboard')}>Back to today</a>
			<a class="btn btn-secondary" href={resolve('/stats')}>See stats</a>
		</div>
	</section>
{/if}
