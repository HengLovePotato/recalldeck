<script lang="ts">
	import { DECK_COLORS } from '../validation';
	import { deckColorClass } from '../format';

	interface Values {
		name?: string;
		description?: string;
		color?: string;
		newPerDay?: string | number;
		reviewsPerDay?: string | number;
	}
	let {
		values = {},
		errors = {},
		idPrefix = 'deck'
	}: { values?: Values; errors?: Record<string, string>; idPrefix?: string } = $props();
</script>

<div class="grid gap-4 sm:grid-cols-2">
	<div class="sm:col-span-2">
		<label class="label" for="{idPrefix}-name">Name</label>
		<input
			class="input"
			id="{idPrefix}-name"
			name="name"
			required
			maxlength="80"
			placeholder="e.g. Japanese N5 kanji"
			value={values.name ?? ''}
			aria-invalid={errors.name ? 'true' : undefined}
		/>
		{#if errors.name}<p class="field-error">{errors.name}</p>{/if}
	</div>
	<div class="sm:col-span-2">
		<label class="label" for="{idPrefix}-description">
			Description <span class="font-normal text-muted">(optional)</span>
		</label>
		<textarea class="input" id="{idPrefix}-description" name="description" rows="2" maxlength="500"
			>{values.description ?? ''}</textarea
		>
		{#if errors.description}<p class="field-error">{errors.description}</p>{/if}
	</div>
	<div>
		<label class="label" for="{idPrefix}-new">New cards per day</label>
		<input
			class="input"
			id="{idPrefix}-new"
			name="newPerDay"
			type="number"
			min="0"
			max="500"
			inputmode="numeric"
			value={values.newPerDay ?? 20}
			aria-invalid={errors.newPerDay ? 'true' : undefined}
		/>
		{#if errors.newPerDay}<p class="field-error">{errors.newPerDay}</p>{/if}
	</div>
	<div>
		<label class="label" for="{idPrefix}-reviews">Maximum reviews per day</label>
		<input
			class="input"
			id="{idPrefix}-reviews"
			name="reviewsPerDay"
			type="number"
			min="0"
			max="5000"
			inputmode="numeric"
			value={values.reviewsPerDay ?? 200}
			aria-invalid={errors.reviewsPerDay ? 'true' : undefined}
		/>
		{#if errors.reviewsPerDay}<p class="field-error">{errors.reviewsPerDay}</p>{/if}
	</div>
	<fieldset class="sm:col-span-2">
		<legend class="label">Colour</legend>
		<div class="flex flex-wrap gap-3">
			{#each DECK_COLORS as c (c)}
				<label class="flex cursor-pointer items-center gap-1.5 text-sm capitalize">
					<input
						type="radio"
						name="color"
						value={c}
						checked={(values.color ?? 'indigo') === c}
						class="accent-brand"
					/>
					<span class="size-4 rounded-full {deckColorClass(c)}" aria-hidden="true"></span>
					{c}
				</label>
			{/each}
		</div>
	</fieldset>
</div>
