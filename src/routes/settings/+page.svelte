<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const errors: Record<string, string> = $derived(form?.errors ?? {});
	const values = $derived((form?.values ?? {}) as Record<string, string>);
	const profileFailed = $derived(form?.form === 'profile' && !form?.success);

	// Full IANA list where supported; otherwise just the current zone.
	const zones: string[] = (() => {
		try {
			return Intl.supportedValuesOf('timeZone');
		} catch {
			return [];
		}
	})();
	const zoneOptions = $derived(
		zones.includes(data.profile.timezone) ? zones : [data.profile.timezone, ...zones]
	);
</script>

<svelte:head><title>Settings · RecallDeck</title></svelte:head>

<h1 class="text-3xl font-bold tracking-tight">Settings</h1>
<p class="mt-1 text-muted">Signed in as {data.profile.email}</p>

<div class="mt-6 grid gap-6 lg:grid-cols-2">
	<form
		method="POST"
		action="?/profile"
		class="panel space-y-4 p-5 sm:p-6"
		novalidate
		use:enhance={() =>
			async ({ update }) =>
				update({ reset: false })}
	>
		<h2 class="text-lg font-semibold">Profile</h2>
		<div>
			<label class="label" for="displayName">Name</label>
			<input
				class="input"
				id="displayName"
				name="displayName"
				maxlength="60"
				value={profileFailed ? values.displayName : data.profile.displayName}
				aria-invalid={errors.displayName ? 'true' : undefined}
			/>
			{#if form?.form === 'profile' && errors.displayName}<p class="field-error">
					{errors.displayName}
				</p>{/if}
		</div>
		<div>
			<label class="label" for="timezone">Time zone</label>
			<select
				class="input"
				id="timezone"
				name="timezone"
				value={profileFailed ? values.timezone : data.profile.timezone}
			>
				{#each zoneOptions as z (z)}<option value={z}>{z.replaceAll('_', ' ')}</option>{/each}
			</select>
			<p class="mt-1 text-xs text-muted">
				Your study day, streaks and daily limits roll over at midnight here.
			</p>
			{#if form?.form === 'profile' && errors.timezone}<p class="field-error">
					{errors.timezone}
				</p>{/if}
		</div>
		<div>
			<label class="label" for="dailyGoal">Daily review goal</label>
			<input
				class="input w-32"
				id="dailyGoal"
				name="dailyGoal"
				type="number"
				min="1"
				max="1000"
				inputmode="numeric"
				value={profileFailed ? values.dailyGoal : data.profile.dailyGoal}
				aria-invalid={errors.dailyGoal ? 'true' : undefined}
			/>
			{#if form?.form === 'profile' && errors.dailyGoal}<p class="field-error">
					{errors.dailyGoal}
				</p>{/if}
		</div>
		<div class="flex items-center gap-3">
			<button class="btn btn-primary" type="submit">Save profile</button>
			{#if form?.form === 'profile' && form?.success}<span class="text-sm text-good" role="status">
					✓ {form.message}
				</span>{/if}
		</div>
	</form>

	<div class="space-y-6">
		<form
			method="POST"
			action="?/password"
			class="panel space-y-4 p-5 sm:p-6"
			novalidate
			use:enhance
		>
			<h2 class="text-lg font-semibold">Change password</h2>
			<div>
				<label class="label" for="currentPassword">Current password</label>
				<input
					class="input"
					id="currentPassword"
					name="currentPassword"
					type="password"
					autocomplete="current-password"
					aria-invalid={errors.currentPassword ? 'true' : undefined}
				/>
				{#if form?.form === 'password' && errors.currentPassword}<p class="field-error">
						{errors.currentPassword}
					</p>{/if}
			</div>
			<div>
				<label class="label" for="newPassword">New password</label>
				<input
					class="input"
					id="newPassword"
					name="newPassword"
					type="password"
					autocomplete="new-password"
					minlength="10"
					aria-invalid={errors.newPassword ? 'true' : undefined}
				/>
				{#if form?.form === 'password' && errors.newPassword}<p class="field-error">
						{errors.newPassword}
					</p>{/if}
			</div>
			<div>
				<label class="label" for="confirmPassword">Confirm new password</label>
				<input
					class="input"
					id="confirmPassword"
					name="confirmPassword"
					type="password"
					autocomplete="new-password"
					aria-invalid={errors.confirmPassword ? 'true' : undefined}
				/>
				{#if form?.form === 'password' && errors.confirmPassword}<p class="field-error">
						{errors.confirmPassword}
					</p>{/if}
			</div>
			<div class="flex items-center gap-3">
				<button class="btn btn-secondary" type="submit">Change password</button>
				{#if form?.form === 'password' && form?.success}<span
						class="text-sm text-good"
						role="status"
					>
						✓ {form.message}
					</span>{/if}
			</div>
		</form>

		<section class="panel p-5 sm:p-6">
			<h2 class="text-lg font-semibold">Session</h2>
			<p class="mt-1 text-sm text-muted">Sign out of RecallDeck on this device.</p>
			<form method="POST" action="/logout" class="mt-3">
				<button class="btn btn-secondary" type="submit">Sign out</button>
			</form>
		</section>
	</div>
</div>
