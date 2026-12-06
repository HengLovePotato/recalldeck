<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import DeckFields from '#lib/components/DeckFields.svelte';
	import DueCounts from '#lib/components/DueCounts.svelte';
	import StateBadge from '#lib/components/StateBadge.svelte';
	import { deckColorClass, pluralize, relativeDue } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errors = $derived((form?.errors ?? {}) as Record<string, string>);
	const values = $derived((form?.values ?? {}) as Record<string, string>);
	const due = $derived(data.deck.counts.dueToday);
	const dueTotal = $derived(due.new + due.learning + due.review);
	const importResult = $derived(
		form?.form === 'importCsv' && 'result' in form
			? (form.result as {
					imported: number;
					duplicates: number;
					errors: { line: number; message: string }[];
				})
			: null
	);
	let addForm: HTMLFormElement | undefined = $state();
	let csvText = $state('');

	function pageQuery(n: number) {
		const params = new SvelteURLSearchParams(page.url.search);
		params.set('page', String(n));
		params.delete('created');
		return params.toString();
	}

	async function loadFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (file) csvText = await file.text();
	}

	const stateOptions = [
		['', 'All cards'],
		['due', 'Due now'],
		['new', 'New'],
		['learning', 'Learning'],
		['relearning', 'Relearning'],
		['review', 'Review'],
		['suspended', 'Suspended']
	] as const;
</script>

<svelte:head><title>{data.deck.name} · RecallDeck</title></svelte:head>

<nav class="text-sm text-muted" aria-label="Breadcrumb">
	<a href={resolve('/decks')} class="hover:text-ink">Decks</a> <span aria-hidden="true">/</span>
	<span class="text-ink" aria-current="page">{data.deck.name}</span>
</nav>

<header class="panel mt-3 overflow-hidden">
	<div class="h-2 {deckColorClass(data.deck.color)}" aria-hidden="true"></div>
	<div class="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
		<div class="min-w-0">
			<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">{data.deck.name}</h1>
			{#if data.deck.description}<p class="mt-1 max-w-2xl text-muted">
					{data.deck.description}
				</p>{/if}
			<div class="mt-3"><DueCounts counts={due} /></div>
			<p class="mt-1 text-sm text-muted">
				{pluralize(data.deck.counts.total, 'card')} · {data.deck.newPerDay} new / day · up to {data
					.deck.reviewsPerDay} reviews / day
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<a
				class="btn btn-secondary"
				href={resolve('/api/v1/[...path]', { path: `decks/${data.deck.id}/export` })}
				download
			>
				Export CSV
			</a>
			{#if dueTotal > 0}
				<a class="btn btn-primary" href={resolve('/study/[deckId]', { deckId: data.deck.id })}>
					Study now
				</a>
			{:else}
				<span class="btn btn-secondary pointer-events-none text-good">✓ All done today</span>
			{/if}
		</div>
	</div>
</header>

{#if data.created}
	<p class="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand" role="status">
		Deck created. Add your first cards on the right — or import a CSV.
	</p>
{/if}

<div class="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
	<section aria-labelledby="cards-heading" class="min-w-0">
		<div class="flex flex-wrap items-baseline justify-between gap-2">
			<h2 id="cards-heading" class="text-lg font-semibold">Cards</h2>
			<p class="text-sm text-muted">{pluralize(data.total, 'match', 'matches')}</p>
		</div>

		<form method="GET" class="mt-3 flex flex-wrap gap-2" data-sveltekit-reset="false" role="search">
			<label class="sr-only" for="q">Search cards</label>
			<input
				class="input min-w-40 flex-1"
				id="q"
				name="q"
				type="search"
				placeholder="Search front or back…"
				value={data.filters.q}
			/>
			<label class="sr-only" for="state">Filter by state</label>
			<select class="input w-auto" id="state" name="state" value={data.filters.state}>
				{#each stateOptions as [value, label] (value)}<option {value}>{label}</option>{/each}
			</select>
			{#if data.tags.length}
				<label class="sr-only" for="tag">Filter by tag</label>
				<select class="input w-auto" id="tag" name="tag" value={data.filters.tag}>
					<option value="">All tags</option>
					{#each data.tags as tag (tag)}<option value={tag}>#{tag}</option>{/each}
				</select>
			{/if}
			<button class="btn btn-secondary" type="submit">Filter</button>
		</form>

		{#if data.cards.length === 0}
			<div class="mt-4 rounded-xl border border-dashed border-line-strong p-8 text-center">
				<p class="font-semibold">
					{data.deck.counts.total === 0 ? 'This deck is empty' : 'No cards match'}
				</p>
				<p class="mt-1 text-sm text-muted">
					{data.deck.counts.total === 0
						? 'Add a card with the form, or import several at once.'
						: 'Try a different search or filter.'}
				</p>
			</div>
		{:else}
			<ul class="panel mt-4 divide-y divide-line">
				{#each data.cards as card (card.id)}
					<li class="flex flex-wrap items-start gap-x-4 gap-y-2 p-4">
						<div class="min-w-0 flex-1 basis-60">
							<a
								href={resolve('/decks/[deckId]/cards/[cardId]', {
									deckId: data.deck.id,
									cardId: card.id
								})}
								class="block truncate font-card text-lg text-ink hover:underline"
							>
								{card.front}
							</a>
							<p class="truncate text-sm text-muted">{card.back}</p>
							{#if card.tags.length}
								<p class="mt-1 text-xs text-muted">{card.tags.map((t) => `#${t}`).join(' ')}</p>
							{/if}
						</div>
						<div class="flex items-center gap-3 text-sm">
							<StateBadge state={card.state} suspended={card.suspended} />
							{#if card.state !== 'new' && !card.suspended}
								<span
									class="w-24 text-right text-muted tabular-nums"
									title={new Date(card.dueAt).toLocaleString()}
								>
									{relativeDue(card.dueAt)}
								</span>
							{/if}
							<form method="POST" action="?/toggleSuspend" use:enhance>
								<input type="hidden" name="cardId" value={card.id} />
								<input type="hidden" name="suspended" value={String(!card.suspended)} />
								<button class="btn btn-ghost px-2 py-1 text-xs" type="submit">
									{card.suspended ? 'Unsuspend' : 'Suspend'}<span class="sr-only">
										{card.front}
									</span>
								</button>
							</form>
						</div>
					</li>
				{/each}
			</ul>
			{#if data.pageCount > 1}
				<nav class="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
					{#if data.page > 1}
						<a
							class="btn btn-secondary"
							href={resolve(`/decks/[deckId]?${pageQuery(data.page - 1)}`, {
								deckId: data.deck.id
							})}
							data-sveltekit-reset="false"
						>
							← Previous
						</a>
					{:else}<span></span>{/if}
					<span class="text-muted">Page {data.page} of {data.pageCount}</span>
					{#if data.page < data.pageCount}
						<a
							class="btn btn-secondary"
							href={resolve(`/decks/[deckId]?${pageQuery(data.page + 1)}`, {
								deckId: data.deck.id
							})}
							data-sveltekit-reset="false"
						>
							Next →
						</a>
					{:else}<span></span>{/if}
				</nav>
			{/if}
		{/if}
	</section>

	<aside class="space-y-5">
		<form
			method="POST"
			action="?/addCard"
			class="panel space-y-3 p-5"
			bind:this={addForm}
			novalidate
			use:enhance={() =>
				async ({ result, update }) => {
					await update({ reset: result.type === 'success' });
					if (result.type === 'success')
						addForm?.querySelector<HTMLTextAreaElement>('#front')?.focus();
				}}
		>
			<h2 class="font-semibold">Add a card</h2>
			<div>
				<label class="label" for="front">Front</label>
				<textarea
					class="input font-card text-base"
					id="front"
					name="front"
					rows="2"
					required
					maxlength="4000"
					placeholder="Question or prompt"
					aria-invalid={form?.form === 'addCard' && errors.front ? 'true' : undefined}
					>{form?.form === 'addCard' && !form?.success ? (values.front ?? '') : ''}</textarea
				>
				{#if form?.form === 'addCard' && errors.front}<p class="field-error">{errors.front}</p>{/if}
			</div>
			<div>
				<label class="label" for="back">Back</label>
				<textarea
					class="input font-card text-base"
					id="back"
					name="back"
					rows="2"
					required
					maxlength="4000"
					placeholder="Answer"
					aria-invalid={form?.form === 'addCard' && errors.back ? 'true' : undefined}
					>{form?.form === 'addCard' && !form?.success ? (values.back ?? '') : ''}</textarea
				>
				{#if form?.form === 'addCard' && errors.back}<p class="field-error">{errors.back}</p>{/if}
			</div>
			<div>
				<label class="label" for="tags">
					Tags <span class="font-normal text-muted">(space separated)</span>
				</label>
				<input
					class="input"
					id="tags"
					name="tags"
					placeholder="verbs a2"
					value={form?.form === 'addCard' && !form?.success ? (values.tags ?? '') : ''}
				/>
				{#if form?.form === 'addCard' && errors.tags}<p class="field-error">{errors.tags}</p>{/if}
			</div>
			<div class="flex items-center gap-3">
				<button class="btn btn-primary" type="submit">Add card</button>
				{#if form?.form === 'addCard' && form?.success}<span
						class="text-sm text-good"
						role="status"
					>
						✓ Added
					</span>{/if}
			</div>
		</form>

		<details class="panel group p-5" open={form?.form === 'importCsv'}>
			<summary class="cursor-pointer font-semibold">Import from CSV</summary>
			<form
				method="POST"
				action="?/importCsv"
				enctype="multipart/form-data"
				class="mt-3 space-y-3"
				use:enhance
			>
				<p class="text-sm text-muted">
					Columns: <code>front,back,tags</code>. A header row is optional; tags are space separated.
					Cards whose front already exists are skipped.
				</p>
				<div>
					<label class="label" for="file">CSV file</label>
					<input
						class="text-sm"
						id="file"
						name="file"
						type="file"
						accept=".csv,text/csv"
						onchange={loadFile}
					/>
				</div>
				<div>
					<label class="label" for="csv">…or paste CSV</label>
					<textarea
						class="input font-mono text-xs"
						id="csv"
						name="csv"
						rows="5"
						bind:value={csvText}
						placeholder="front,back,tags&#10;hola,hello,greetings"></textarea>
				</div>
				<button class="btn btn-secondary" type="submit">Import</button>
				{#if form?.form === 'importCsv' && form?.message && !importResult}
					<p class="field-error" role="alert">{form.message}</p>
				{/if}
				{#if importResult}
					<div class="rounded-lg bg-paper p-3 text-sm" role="status">
						<p>
							<strong>{pluralize(importResult.imported, 'card')}</strong>
							imported{#if importResult.duplicates}, {importResult.duplicates} duplicate{importResult.duplicates ===
								1
									? ''
									: 's'} skipped{/if}.
						</p>
						{#if importResult.errors.length}
							<ul class="mt-2 list-disc pl-5 text-again">
								{#each importResult.errors.slice(0, 5) as e (e.line)}<li>
										Line {e.line}: {e.message}
									</li>{/each}
							</ul>
						{/if}
					</div>
				{/if}
			</form>
		</details>

		<details class="panel p-5" open={form?.form === 'updateDeck'}>
			<summary class="cursor-pointer font-semibold">Deck settings</summary>
			<form
				method="POST"
				action="?/updateDeck"
				class="mt-4 space-y-4"
				use:enhance={() =>
					async ({ update }) =>
						update({ reset: false })}
				novalidate
			>
				<DeckFields
					values={form?.form === 'updateDeck' && !form?.success ? values : data.deck}
					errors={form?.form === 'updateDeck' ? errors : {}}
					idPrefix="edit"
				/>
				{#if form?.form === 'updateDeck' && form?.message}
					<p class={form?.success ? 'text-sm text-good' : 'field-error'} role="status">
						{form.message}
					</p>
				{/if}
				<button class="btn btn-secondary" type="submit">Save settings</button>
			</form>
		</details>

		<details class="panel border-again/30 p-5">
			<summary class="cursor-pointer font-semibold text-again">Delete deck</summary>
			<form method="POST" action="?/deleteDeck" class="mt-3 space-y-3">
				<p class="text-sm text-muted">
					This permanently deletes the deck, its {pluralize(data.deck.counts.total, 'card')} and all review
					history.
				</p>
				<label class="flex items-center gap-2 text-sm">
					<input type="checkbox" name="confirm" value="yes" class="accent-again" /> I understand, delete
					it
				</label>
				{#if form?.form === 'deleteDeck' && form?.message}<p class="field-error">
						{form.message}
					</p>{/if}
				<button class="btn btn-danger" type="submit">Delete deck</button>
			</form>
		</details>
	</aside>
</div>
