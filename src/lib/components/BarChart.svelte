<script lang="ts">
	/**
	 * Accessible SVG bar chart drawn at the container's real pixel width, so labels keep their
	 * size on any screen. Optional `part` splits each bar (e.g. remembered vs. forgot).
	 * A visually-hidden table carries the same data for screen readers.
	 */
	interface Datum {
		label: string;
		value: number;
		part?: number;
		title?: string;
	}
	let {
		data,
		title,
		height = 140,
		color = 'var(--color-brand)',
		partColor = 'color-mix(in srgb, var(--color-brand) 35%, white)',
		labelEvery = 1,
		valueLabel = 'Value',
		partLabel = 'Part'
	}: {
		data: Datum[];
		title: string;
		height?: number;
		color?: string;
		partColor?: string;
		labelEvery?: number;
		valueLabel?: string;
		partLabel?: string;
	} = $props();

	let width = $state(600);
	const top = 18;
	const bottom = 22;
	const max = $derived(Math.max(1, ...data.map((d) => d.value)));
	const slot = $derived(width / Math.max(1, data.length));
	const barW = $derived(Math.max(2, Math.min(36, slot * 0.66)));
	const scale = (v: number) => ((height - top - bottom) * v) / max;
	const hasPart = $derived(data.some((d) => d.part !== undefined));
	const showValues = $derived(slot >= 22);

	function anchor(cx: number): 'start' | 'middle' | 'end' {
		if (cx < 24) return 'start';
		if (cx > width - 24) return 'end';
		return 'middle';
	}
	function labelX(cx: number): number {
		const a = anchor(cx);
		return a === 'start'
			? Math.max(0, cx - barW / 2)
			: a === 'end'
				? Math.min(width, cx + barW / 2)
				: cx;
	}
</script>

<figure class="w-full" bind:clientWidth={width}>
	<svg viewBox="0 0 {width} {height}" width="100%" {height} role="img" aria-label={title}>
		<line
			x1="0"
			x2={width}
			y1={height - bottom}
			y2={height - bottom}
			stroke="var(--color-line-strong)"
		/>
		{#each data as d, i (d.label + i)}
			{@const x = i * slot + (slot - barW) / 2}
			{@const cx = x + barW / 2}
			{@const h = scale(d.value)}
			<g data-bar={d.label}>
				<title>{d.title ?? `${d.label}: ${d.value}`}</title>
				<rect {x} y={height - bottom - h} width={barW} height={h} rx="3" fill={color} />
				{#if d.part !== undefined && d.value > 0}
					{@const ph = scale(d.value - d.part)}
					<rect {x} y={height - bottom - h} width={barW} height={ph} rx="3" fill={partColor} />
				{/if}
				{#if d.value > 0 && showValues}
					<text
						x={cx}
						y={height - bottom - h - 5}
						text-anchor="middle"
						font-size="11"
						fill="var(--color-muted)"
					>
						{d.value}
					</text>
				{/if}
				{#if i % labelEvery === 0}
					<text
						x={labelX(cx)}
						y={height - 6}
						text-anchor={anchor(cx)}
						font-size="11"
						fill="var(--color-muted)"
					>
						{d.label}
					</text>
				{/if}
			</g>
		{/each}
	</svg>
	<table class="sr-only">
		<caption>{title}</caption>
		<thead>
			<tr>
				<th>Day</th><th>{valueLabel}</th>{#if hasPart}<th>{partLabel}</th>{/if}
			</tr>
		</thead>
		<tbody>
			{#each data as d, i (d.label + i)}
				<tr>
					<td>{d.label}</td><td>{d.value}</td>{#if hasPart}<td>{d.part ?? ''}</td>{/if}
				</tr>
			{/each}
		</tbody>
	</table>
</figure>
