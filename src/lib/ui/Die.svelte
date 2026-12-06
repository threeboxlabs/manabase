<script lang="ts" module>
	// Outline shapes in a 100×100 box. sides = 2 is a coin.
	const SHAPES: Record<number, string> = {
		2: 'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92Z',
		4: 'M50 6 95 88H5Z',
		6: 'M18 8h64a10 10 0 0 1 10 10v64a10 10 0 0 1-10 10H18A10 10 0 0 1 8 82V18A10 10 0 0 1 18 8Z',
		8: 'M50 3 97 50 50 97 3 50Z',
		10: 'M50 3 95 42 50 97 5 42Z',
		12: 'M50 4 95 37 78 92H22L5 37Z',
		20: 'M50 3 91 26.5V73.5L50 97 9 73.5V26.5Z'
	};
	// Inner facet lines that make a d20 read as a d20.
	const FACETS: Record<number, string> = {
		20: 'M50 3 50 22M9 26.5 26 64M91 26.5 74 64M26 64 50 22 74 64ZM26 64 9 73.5M74 64 91 73.5M26 64 50 97 74 64',
		2: 'M50 12a38 38 0 1 1 0 76a38 38 0 1 1 0-76Z'
	};
	const Y: Record<number, number> = { 4: 64, 10: 46, 20: 50 };
</script>

<script lang="ts">
	let { sides, value, win = false }: { sides: number; value: number; win?: boolean } = $props();
	const shape = $derived(SHAPES[sides] ?? SHAPES[6]);
	const text = $derived(sides === 2 ? (value ? 'Heads' : 'Tails') : String(value));
	const fontSize = $derived(sides === 2 ? 17 : text.length > 1 ? 30 : 36);
</script>

<svg viewBox="0 0 100 100" class:win role="img" aria-label="d{sides}: {text}">
	<path class="body" d={shape} />
	{#if FACETS[sides]}<path class="facets" d={FACETS[sides]} />{/if}
	<text x="50" y={Y[sides] ?? 50} font-size={fontSize}>{text}</text>
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.body {
		fill: rgb(0 0 0 / 0.35);
		stroke: currentColor;
		stroke-width: 3.5;
		stroke-linejoin: round;
	}
	.facets {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linejoin: round;
		opacity: 0.35;
	}
	text {
		fill: currentColor;
		font-weight: 800;
		text-anchor: middle;
		dominant-baseline: central;
		paint-order: stroke;
		stroke: rgb(0 0 0 / 0.6);
		stroke-width: 5px;
	}
	.win .body {
		fill: currentColor;
	}
	.win .facets {
		stroke: #000;
	}
	.win text {
		fill: #000;
		stroke: none;
	}
</style>
