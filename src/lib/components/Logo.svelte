<script lang="ts">
	let {
		size = 32,
		withText = true,
		textClass = ''
	}: { size?: number; withText?: boolean; textClass?: string } = $props();
</script>

<span class="inline-flex items-center gap-2">
	<svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
		<rect x="11" y="6" width="30" height="22" rx="4" fill="#c9cff5" transform="rotate(8 26 17)" />
		<rect x="6" y="12" width="32" height="24" rx="4" fill="#3546a8" />
		<rect x="10" y="17" width="16" height="2.5" rx="1.25" fill="#ffffff" opacity="0.9" />
		<rect x="10" y="22" width="11" height="2.5" rx="1.25" fill="#ffffff" opacity="0.6" />
		<circle cx="35" cy="34" r="9" fill="#d97a06" />
		<path
			d="M31 34a4 4 0 1 0 1.3-2.95"
			fill="none"
			stroke="#ffffff"
			stroke-width="2.2"
			stroke-linecap="round"
		/>
		<path
			d="M30.6 29.2v3.4h3.4"
			fill="none"
			stroke="#ffffff"
			stroke-width="2.2"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	</svg>
	{#if withText}
		<span class="text-lg font-bold tracking-tight text-ink {textClass}">
			Recall<span class="text-brand">Deck</span>
		</span>
	{/if}
</span>
