<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import StateBadge from '#lib/components/StateBadge.svelte';
	import { pluralize, relativeDue } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const errors: Record<string, string> = $derived(form?.errors ?? {});
	const values = $derived((form?.values ?? {}) as Record<string, string>);
	const failedSave = $derived(form?.form === 'save' && !form?.success);

	const ratingNames = ['', 'Again', 'Hard', 'Good', 'Easy'];
	const ratingClass = ['', 'text-again', 'text-hard', 'text-good', 'text-easy'];
	const fmt = (iso: string) =>
		new Date(iso).toLocaleString('en-GB', {
			day: 'numeric',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		});
</script>

<svelte:head><title>Edit card · {data.deck.name} · RecallDeck</title></svelte:head>

<nav class="text-sm text-muted" aria-label="Breadcrumb">
	<a href={resolve('/decks')} class="hover:text-ink">Decks</a> <span aria-hidden="true">/</span>
	<a href={resolve('/decks/[deckId]', { deckId: data.deck.id })} class="hover:text-ink">
		{data.deck.name}
	</a>
	<span aria-hidden="true">/</span> <span class="text-ink" aria-current="page">Card</span>
</nav>

<div class="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
	<form
		method="POST"
		action="?/save"
		class="panel space-y-4 p-5 sm:p-6"
		novalidate
		use:enhance={() =>
			async ({ update }) =>
				update({ reset: false })}
	>
		<div class="flex items-center justify-between gap-3">
			<h1 class="text-xl font-bold">Edit card</h1>
			<StateBadge state={data.card.state} suspended={data.card.suspended} />
		</div>
		<div>
			<label class="label" for="front">Front</label>
			<textarea
				class="input font-card text-lg"
				id="front"
				name="front"
				rows="3"
				maxlength="4000"
				required
				aria-invalid={errors.front ? 'true' : undefined}
				>{failedSave ? values.front : data.card.front}</textarea
			>
			{#if errors.front}<p class="field-error">{errors.front}</p>{/if}
		</div>
		<div>
			<label class="label" for="back">Back</label>
			<textarea
				class="input font-card text-lg"
				id="back"
				name="back"
				rows="3"
				maxlength="4000"
				required
				aria-invalid={errors.back ? 'true' : undefined}
				>{failedSave ? values.back : data.card.back}</textarea
			>
			{#if errors.back}<p class="field-error">{errors.back}</p>{/if}
		</div>
		<div>
			<label class="label" for="tags">Tags</label>
			<input
				class="input"
				id="tags"
				name="tags"
				value={failedSave ? values.tags : data.card.tags.join(' ')}
			/>
			{#if errors.tags}<p class="field-error">{errors.tags}</p>{/if}
		</div>
		<div class="flex flex-wrap items-center gap-3">
			<button class="btn btn-primary" type="submit">Save changes</button>
			<a class="btn btn-ghost" href={resolve('/decks/[deckId]', { deckId: data.deck.id })}>
				Back to deck
			</a>
			{#if form?.message && (form.form === 'save' || form.form === 'reset')}
				<span class={form.success ? 'text-sm text-good' : 'field-error'} role="status">
					{form.message}
				</span>
			{/if}
		</div>
	</form>

	<aside class="space-y-5">
		<section class="panel p-5" aria-labelledby="sched-heading">
			<h2 id="sched-heading" class="font-semibold">Scheduling</h2>
			<dl class="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
				<dt class="text-muted">Next due</dt>
				<dd class="tabular-nums">
					{data.card.state === 'new' ? 'When introduced' : relativeDue(data.card.dueAt)}
				</dd>
				<dt class="text-muted">Interval</dt>
				<dd class="tabular-nums">{pluralize(data.card.intervalDays, 'day')}</dd>
				<dt class="text-muted">Ease</dt>
				<dd class="tabular-nums">{(data.card.easeFactor / 1000).toFixed(2)}×</dd>
				<dt class="text-muted">Reviews</dt>
				<dd class="tabular-nums">{data.card.reps}</dd>
				<dt class="text-muted">Lapses</dt>
				<dd class="tabular-nums">{data.card.lapses}</dd>
			</dl>
			<div class="mt-4 flex flex-wrap gap-2">
				<form method="POST" action="?/toggleSuspend" use:enhance>
					<input type="hidden" name="suspended" value={String(!data.card.suspended)} />
					<button class="btn btn-secondary" type="submit">
						{data.card.suspended ? 'Unsuspend' : 'Suspend'}
					</button>
				</form>
				<form method="POST" action="?/reset" use:enhance>
					<button
						class="btn btn-secondary"
						type="submit"
						disabled={data.card.state === 'new' && data.card.reps === 0}
					>
						Reset progress
					</button>
				</form>
				<form method="POST" action="?/delete">
					<button class="btn btn-ghost text-again" type="submit">Delete</button>
				</form>
			</div>
		</section>

		<section class="panel p-5" aria-labelledby="history-heading">
			<h2 id="history-heading" class="font-semibold">Review history</h2>
			{#if data.history.length === 0}
				<p class="mt-2 text-sm text-muted">Not reviewed yet.</p>
			{:else}
				<table class="mt-3 w-full text-sm">
					<thead class="text-left text-xs text-muted">
						<tr>
							<th class="pb-1 font-medium">When</th><th class="pb-1 font-medium">Answer</th><th
								class="pb-1 text-right font-medium"
							>
								Next gap
							</th>
						</tr>
					</thead>
					<tbody>
						{#each data.history as h (h.id)}
							<tr class="border-t border-line">
								<td class="py-1.5">{fmt(h.reviewedAt)}</td>
								<td class="py-1.5 font-medium {ratingClass[h.rating]}">{ratingNames[h.rating]}</td>
								<td class="py-1.5 text-right tabular-nums">
									{h.intervalAfter > 0 ? `${h.intervalAfter}d` : 'minutes'}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		</section>
	</aside>
</div>
