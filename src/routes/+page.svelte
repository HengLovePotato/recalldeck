<script lang="ts">
	import { resolve } from '$app/paths';

	const steps = [
		{
			title: 'Write cards — or import them',
			body: 'Type a question and its answer, add tags, or paste a CSV exported from a spreadsheet or another app.'
		},
		{
			title: 'Study what’s due today',
			body: 'Each session mixes short learning steps, due reviews and a few new cards, capped by daily limits you control.'
		},
		{
			title: 'Rate your recall',
			body: 'Again, Hard, Good or Easy. The scheduler stretches the gap each time you remember and pulls the card back when you forget.'
		}
	];
</script>

<svelte:head><title>RecallDeck · Remember what you learn</title></svelte:head>

<section class="grid items-center gap-10 py-8 md:grid-cols-[1.1fr_0.9fr] md:py-16">
	<div>
		<p class="eyebrow text-brand">Spaced-repetition flashcards</p>
		<h1 class="mt-3 text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">
			Remember what you learn, <span class="text-brand">for good.</span>
		</h1>
		<p class="mt-5 max-w-xl text-lg text-muted">
			RecallDeck schedules every card for the moment you’re about to forget it. Ten focused minutes
			a day beat an hour of cramming — and your streak keeps you honest.
		</p>
		<div class="mt-8 flex flex-wrap gap-3">
			<a href={resolve('/signup')} class="btn btn-primary px-5 py-2.5 text-base">
				Create a free account
			</a>
			<a href={resolve('/login')} class="btn btn-secondary px-5 py-2.5 text-base">Try the demo</a>
		</div>
		<p class="mt-3 text-sm text-muted">
			Demo: <code class="rounded bg-surface px-1">demo@recalldeck.app</code> /
			<code class="rounded bg-surface px-1">recalldeck-demo</code>
		</p>
	</div>

	<div class="relative mx-auto h-72 w-full max-w-sm" aria-hidden="true">
		<div class="panel absolute inset-x-6 top-2 h-52 rotate-6 bg-[#eef0fb]"></div>
		<div class="panel absolute inset-x-3 top-6 h-52 -rotate-3"></div>
		<div
			class="panel absolute inset-x-0 top-10 flex h-56 flex-col items-center justify-center gap-3 p-6 text-center font-card"
		>
			<p class="text-2xl">¿Dónde está la biblioteca?</p>
			<hr class="w-12 border-line-strong" />
			<p class="text-xl text-brand">Where is the library?</p>
			<div class="mt-2 flex gap-2 font-sans text-xs font-semibold">
				<span class="rounded-md border px-2 py-1 text-again">1m</span>
				<span class="rounded-md border px-2 py-1 text-hard">2d</span>
				<span class="rounded-md border px-2 py-1 text-good">5d</span>
				<span class="rounded-md border px-2 py-1 text-easy">9d</span>
			</div>
		</div>
	</div>
</section>

<section aria-labelledby="how" class="py-6">
	<h2 id="how" class="text-2xl font-bold">How it works</h2>
	<ol class="mt-6 grid gap-4 md:grid-cols-3">
		{#each steps as step, i (step.title)}
			<li class="panel p-5">
				<span
					class="inline-flex size-8 items-center justify-center rounded-full bg-brand-soft font-bold text-brand"
				>
					{i + 1}
				</span>
				<h3 class="mt-3 font-semibold">{step.title}</h3>
				<p class="mt-1 text-sm text-muted">{step.body}</p>
			</li>
		{/each}
	</ol>
</section>
