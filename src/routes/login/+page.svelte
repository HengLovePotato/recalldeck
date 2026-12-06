<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
	const errors: Record<string, string> = $derived(form?.errors ?? {});
</script>

<svelte:head><title>Sign in · RecallDeck</title></svelte:head>

<section class="mx-auto max-w-md py-6 sm:py-12">
	<h1 class="text-3xl font-bold">Welcome back</h1>
	<p class="mt-2 text-muted">Sign in to see what’s due today.</p>

	{#if data.signedOut}
		<p class="mt-6 rounded-lg border border-line bg-surface px-4 py-3 text-sm" role="status">
			You’ve been signed out.
		</p>
	{/if}

	<form
		method="POST"
		class="panel mt-6 space-y-4 p-6"
		use:enhance={() => {
			submitting = true;
			return async ({ update }) => {
				await update();
				submitting = false;
			};
		}}
		novalidate
	>
		{#if form?.message && !Object.keys(errors).length}
			<p class="rounded-lg bg-again/5 px-3 py-2 text-sm text-again" role="alert">{form.message}</p>
		{/if}
		<div>
			<label class="label" for="email">Email</label>
			<input
				class="input"
				id="email"
				name="email"
				type="email"
				autocomplete="email"
				required
				value={(form?.values as { email?: string } | undefined)?.email ?? ''}
				aria-invalid={errors.email ? 'true' : undefined}
				aria-describedby={errors.email ? 'email-error' : undefined}
			/>
			{#if errors.email}<p class="field-error" id="email-error">{errors.email}</p>{/if}
		</div>
		<div>
			<label class="label" for="password">Password</label>
			<input
				class="input"
				id="password"
				name="password"
				type="password"
				autocomplete="current-password"
				required
				aria-invalid={errors.password ? 'true' : undefined}
				aria-describedby={errors.password ? 'password-error' : undefined}
			/>
			{#if errors.password}<p class="field-error" id="password-error">{errors.password}</p>{/if}
		</div>
		<button class="btn btn-primary w-full py-2.5" type="submit" disabled={submitting}>
			{submitting ? 'Signing in…' : 'Sign in'}
		</button>
		<p class="text-center text-sm text-muted">
			Try <code>demo@recalldeck.app</code> / <code>recalldeck-demo</code>
		</p>
	</form>

	<p class="mt-6 text-center text-sm text-muted">
		New here? <a class="font-semibold text-brand hover:underline" href={resolve('/signup')}>
			Create an account
		</a>
	</p>
</section>
