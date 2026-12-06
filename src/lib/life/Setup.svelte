<script lang="ts">
	import { life, COLORS } from './game.svelte';
	import { boardLayout, rotateClockwise, AREA } from './layouts';
	import { players } from '../players.svelte';
	import PlayerPicker from '../ui/PlayerPicker.svelte';
	import Icon from '../ui/Icon.svelte';
	import SiteHeader from '../ui/SiteHeader.svelte';

	let count = $state(2);
	let start = $state(20);
	let commander = $state(false);
	/**
	 * One slot per board position. A slot keeps its colour and default name
	 * (P1, P2…) as it moves; `id` is the chosen player, or null.
	 */
	type Slot = { n: number; id: string | null };
	let seats = $state<Slot[]>([
		{ n: 0, id: null },
		{ n: 1, id: null }
	]);
	const ids = $derived(seats.map((s) => s.id));
	let pick = $state<number | null>(null);

	let w = $state(390);
	let h = $state(844);
	const L = $derived(boardLayout(count, 'auto', w > h));

	const LIVES = [20, 25, 30, 40];

	function setCount(n: number) {
		count = n;
		const kept = seats.filter((s) => s.n < n).sort((a, b) => a.n - b.n);
		for (let k = kept.length; k < n; k++) kept.push({ n: k, id: null });
		seats = kept;
		pick = null;
	}
	function setLife(n: number) {
		start = n;
		commander = n === 40;
	}
	function toggle(id: string) {
		const at = ids.indexOf(id);
		if (at >= 0) seats[at].id = null;
		else {
			// Fill the lowest-numbered empty slot, wherever it sits on the table.
			const empty = seats.filter((s) => !s.id).sort((a, b) => a.n - b.n)[0];
			if (empty) empty.id = id;
		}
	}
	function tapSeat(i: number) {
		if (pick === null) pick = i;
		else {
			[seats[pick], seats[i]] = [seats[i], seats[pick]];
			pick = null;
		}
	}
	/** Everyone moves one seat clockwise around the table. */
	function rotate() {
		seats = rotateClockwise(L).map((f) => seats[f]);
		pick = null;
	}
	const seatName = (s: Slot) => (s.id ? players.name(s.id) : `P${s.n + 1}`);
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} />

<div class="page">
	<SiteHeader />

	<div class="seg">
		{#each [2, 3, 4, 5, 6] as n (n)}
			<button aria-pressed={count === n} onclick={() => setCount(n)}>{n}p</button>
		{/each}
	</div>

	<div class="row">
		<div class="seg">
			{#each LIVES as n (n)}
				<button aria-pressed={start === n} onclick={() => setLife(n)}>{n}</button>
			{/each}
		</div>
		<input
			class="field custom"
			type="number"
			inputmode="numeric"
			min="1"
			aria-label="Custom starting life"
			value={start}
			oninput={(e) => {
				const v = +e.currentTarget.value;
				if (v > 0) start = v;
			}}
		/>
	</div>
	<div class="seg">
		<button aria-pressed={commander} onclick={() => (commander = !commander)}>Commander</button>
	</div>

	<div class="mini-wrap">
		<div
			class="mini"
			style:aspect-ratio="{w} / {h}"
			style:grid-template-areas={L.areas.map((a) => `"${a}"`).join(' ')}
			style:grid-template-columns={L.cols}
			style:grid-template-rows={L.rows}
		>
			{#each seats as s, i (i)}
				<button
					style:grid-area={AREA[i]}
					style:background={COLORS[s.n % COLORS.length]}
					class:picked={pick === i}
					class:empty={!s.id}
					onclick={() => tapSeat(i)}
				>
					<span style:rotate="{L.rot[i]}deg">{seatName(s)}</span>
				</button>
			{/each}
		</div>
		<button class="btn icon" aria-label="Rotate seats" onclick={rotate}><Icon name="flip" /></button>
	</div>

	<PlayerPicker selected={ids} ontoggle={toggle} onclear={() => seats.forEach((s) => (s.id = null))} />

	<button class="btn primary go" onclick={() => life.start({ count, start, commander, ids: ids.map((id) => id ?? ''), slots: seats.map((s) => s.n) })}>
		Start
	</button>
</div>

<style>
	.custom {
		width: 80px;
		text-align: center;
	}
	.mini-wrap {
		display: flex;
		align-items: flex-start;
		justify-content: center;
		gap: 8px;
	}
	.mini {
		display: grid;
		gap: 3px;
		height: min(34dvh, 300px);
		max-width: calc(100% - 52px);
		padding: 3px;
		border-radius: 12px;
		background: #000;
		box-shadow: 0 0 0 1px var(--key-edge);
	}
	.mini button {
		display: grid;
		place-items: center;
		min-width: 0;
		overflow: hidden;
		border: 0;
		border-radius: 8px;
		color: #fff;
		font-weight: 650;
		font-size: 0.85rem;
	}
	.mini span {
		max-width: 100%;
		padding: 0 4px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.mini .empty {
		opacity: 0.55;
	}
	.mini .picked {
		box-shadow: inset 0 0 0 3px #fff;
		opacity: 1;
	}
</style>
