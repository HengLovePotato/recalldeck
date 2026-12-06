<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let submitting = $state(false);
	let timezone = $state('UTC');
	const errors: Record<string, string> = $derived(form?.errors ?? {});
	const values = $derived((form?.values ?? {}) as { email?: string; displayName?: string });

	onMount(() => {
		timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
	});
</script>

<svelte:head><title>Create account · RecallDeck</title></svelte:head>

<section class="mx-auto max-w-md py-6 sm:py-12">
	<h1 class="text-3xl font-bold">Start remembering</h1>
	<p class="mt-2 text-muted">
		Free, no credit card. Your days roll over at midnight in your time zone.
	</p>

	<form
		method="POST"
		class="panel mt-6 space-y-4 p-6"
		novalidate
		use:enhance={() => {
			submitting = true;
			return async ({ update }) => {
				await update();
				submitting = false;
			};
		}}
	>
		{#if form?.message && !Object.keys(errors).length}
			<p class="rounded-lg bg-again/5 px-3 py-2 text-sm text-again" role="alert">{form.message}</p>
		{/if}
		<input type="hidden" name="timezone" value={timezone} />
		<div>
			<label class="label" for="displayName">Your name</label>
			<input
				class="input"
				id="displayName"
				name="displayName"
				autocomplete="name"
				required
				maxlength="60"
				value={values.displayName ?? ''}
				aria-invalid={errors.displayName ? 'true' : undefined}
				aria-describedby={errors.displayName ? 'name-error' : undefined}
			/>
			{#if errors.displayName}<p class="field-error" id="name-error">{errors.displayName}</p>{/if}
		</div>
		<div>
			<label class="label" for="email">Email</label>
			<input
				class="input"
				id="email"
				name="email"
				type="email"
				autocomplete="email"
				required
				value={values.email ?? ''}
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
				autocomplete="new-password"
				minlength="10"
				required
				aria-invalid={errors.password ? 'true' : undefined}
				aria-describedby="password-help{errors.password ? ' password-error' : ''}"
			/>
			<p class="mt-1 text-xs text-muted" id="password-help">
				At least 10 characters. A short phrase works well.
			</p>
			{#if errors.password}<p class="field-error" id="password-error">{errors.password}</p>{/if}
		</div>
		<button class="btn btn-primary w-full py-2.5" type="submit" disabled={submitting}>
			{submitting ? 'Creating account…' : 'Create account'}
		</button>
		<p class="text-center text-xs text-muted">
			Time zone detected: <span data-testid="tz">{timezone}</span>
		</p>
	</form>

	<p class="mt-6 text-center text-sm text-muted">
		Already have an account? <a
			class="font-semibold text-brand hover:underline"
			href={resolve('/login')}
		>
			Sign in
		</a>
	</p>
</section>
