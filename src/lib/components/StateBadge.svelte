<script lang="ts">
	import { STATE_LABELS } from '../format';

	let { state, suspended = false }: { state: string; suspended?: boolean } = $props();

	const styles: Record<string, string> = {
		new: 'bg-[#eaf1fd] text-state-new',
		learning: 'bg-[#fef3e6] text-state-learning',
		relearning: 'bg-[#fef3e6] text-state-learning',
		review: 'bg-[#e8f6ef] text-state-review'
	};
</script>

{#if suspended}
	<span
		class="inline-flex items-center rounded-full bg-[#eef0f3] px-2 py-0.5 text-xs font-semibold text-muted"
	>
		Suspended
	</span>
{:else}
	<span
		class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold {styles[state] ??
			styles.new}"
	>
		{STATE_LABELS[state] ?? state}
	</span>
{/if}
