<script lang="ts">
	import StateBadge from './StateBadge.svelte';

	let {
		front,
		back,
		revealed,
		state,
		tags = [],
		accent = 'bg-brand'
	}: {
		front: string;
		back: string;
		revealed: boolean;
		state: string;
		tags?: string[];
		accent?: string;
	} = $props();
</script>

<article
	class="panel relative flex min-h-72 flex-col overflow-hidden sm:min-h-80"
	aria-live="polite"
	aria-label="Flashcard"
>
	<div class="h-1.5 w-full {accent}" aria-hidden="true"></div>
	<header class="flex items-center justify-between px-5 pt-4">
		<StateBadge {state} />
		{#if tags.length}
			<ul class="flex flex-wrap justify-end gap-1" aria-label="Tags">
				{#each tags as tag (tag)}
					<li class="rounded bg-paper px-1.5 py-0.5 text-xs text-muted">#{tag}</li>
				{/each}
			</ul>
		{/if}
	</header>

	<div
		class="flex flex-1 flex-col justify-center gap-5 bg-[repeating-linear-gradient(transparent_0_31px,#e8ecf8_31px_32px)] px-6 py-8 text-center font-card"
	>
		<p
			class="text-2xl leading-snug break-words whitespace-pre-line text-ink sm:text-3xl"
			data-side="front"
		>
			{front}
		</p>
		{#if revealed}
			<hr class="mx-auto w-16 border-line-strong" />
			<p
				class="text-xl leading-snug break-words whitespace-pre-line text-brand sm:text-2xl"
				data-side="back"
			>
				{back}
			</p>
		{/if}
	</div>
</article>
