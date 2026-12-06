<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
</script>

<svelte:head><title>{page.status} · RecallDeck</title></svelte:head>

<section class="mx-auto max-w-md py-16 text-center">
	<p class="eyebrow">Error {page.status}</p>
	<h1 class="mt-2 text-3xl font-bold">
		{page.status === 404 ? 'We couldn’t find that page' : 'Something went wrong'}
	</h1>
	<p class="mt-3 text-muted">{page.error?.message ?? 'Please try again.'}</p>
	<a class="btn btn-primary mt-6" href={resolve('/dashboard')}>Back to today</a>
</section>
