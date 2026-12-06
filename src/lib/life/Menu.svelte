<script lang="ts">
	import { life, ui, COLORS, type Layout } from './game.svelte';
	import { roll, flipCoin } from '../roll.svelte';
	import { rotateClockwise, type BoardLayout } from './layouts';
	import Icon from '../ui/Icon.svelte';

	let { dialog = $bindable(), layout }: { dialog?: HTMLDialogElement; layout: BoardLayout } = $props();

	const g = $derived(life.game!);
	let showLog = $state(false);

	const close = () => dialog?.close();
	const LAYOUTS: Layout[] = ['auto', 'rows', 'sides'];

	const time = (t: number) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
	const elapsed = $derived.by(() => {
		const m = Math.floor((Date.now() - g.started) / 60_000);
		return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
	});
</script>

<dialog bind:this={dialog} onclick={(e) => e.target === dialog && close()} onclose={() => (showLog = false)}>
	<div class="wrap stack">
		<div class="row">
			<button class="btn" disabled={!ui.canUndo} onclick={() => life.undo()}><Icon name="undo" />Undo</button>
			<span class="grow muted small">Game time {elapsed}</span>
			<button class="btn icon ghost" aria-label="Close menu" onclick={close}><Icon name="x" /></button>
		</div>

		{#if showLog}
			<div class="row"><button class="btn sm ghost" onclick={() => (showLog = false)}><Icon name="back" size={16} />Back</button></div>
			<ol class="log">
				{#each g.log.toReversed() as e, k (g.log.length - k)}
					<li class="row small">
						<span class="muted">{time(e.t)}</span>
						{#if e.seat >= 0}<i style:background={COLORS[g.seats[e.seat]?.color ?? 0]}></i><b>{g.seats[e.seat]?.name}</b>{/if}
						<span class="grow">{e.text}</span>
					</li>
				{:else}
					<li class="muted small">Nothing yet.</li>
				{/each}
			</ol>
		{:else}
			<section class="stack">
				<span class="label">Start</span>
				<div class="row wrap-row">
					<button class="btn sm" onclick={() => (life.pickFirst(), close())}><Icon name="shuffle" size={16} />Random first</button>
					<button class="btn sm" onclick={() => (life.rollAll(), close())}><Icon name="dice" size={16} />d20 each</button>
					<button class="btn sm" onclick={() => (close(), roll(6))}>d6</button>
					<button class="btn sm" onclick={() => (close(), roll(20))}>d20</button>
					<button class="btn sm" onclick={() => (close(), flipCoin())}>Coin</button>
				</div>
			</section>

			<section class="stack">
				<span class="label">Monarch</span>
				{@render seatChips('monarch')}
				<span class="label">Initiative</span>
				{@render seatChips('initiative')}
				<div class="row">
					<span class="label grow">Day / Night</span>
					<button class="btn sm" onclick={() => life.cycleDay()}>
						{#if g.day === 'day'}<Icon name="sun" size={16} />Day{:else if g.day === 'night'}<Icon name="moon" size={16} />Night{:else}Off{/if}
					</button>
				</div>
			</section>

			<section class="stack">
				<span class="label">Board</span>
				<div class="seg">
					{#each LAYOUTS as l (l)}
						<button aria-pressed={g.layout === l} onclick={() => (g.layout = l)}>
							{l === 'auto' ? 'Auto' : l === 'rows' ? 'Across' : 'Sides'}
						</button>
					{/each}
				</div>
				<div class="row wrap-row">
					<button class="btn sm" onclick={() => (close(), life.setArrange(true))}>
						<Icon name="shuffle" size={16} />Move seats
					</button>
					<button class="btn sm" onclick={() => (life.permute(rotateClockwise(layout)), close())}>
						<Icon name="flip" size={16} />Rotate seats
					</button>
					<button class="btn sm" onclick={() => (showLog = true)}><Icon name="list" size={16} />History ({g.log.length})</button>
					<button class="btn sm" onclick={() => confirm('Reset all life totals?') && (life.reset(), close())}>
						<Icon name="reset" size={16} />Reset
					</button>
					<button class="btn sm danger" onclick={() => confirm('End this game?') && (close(), life.end())}>
						<Icon name="power" size={16} />End game
					</button>
				</div>
			</section>
		{/if}
	</div>
</dialog>

{#snippet seatChips(kind: 'monarch' | 'initiative')}
	<div class="seg">
		{#each g.seats as s, i (i)}
			<button aria-pressed={g[kind] === i} onclick={() => life.setMarker(kind, i)}>
				<i style:background={COLORS[s.color]}></i>{s.name}
			</button>
		{/each}
	</div>
{/snippet}

<style>
	dialog {
		width: 420px;
	}
	.wrap {
		padding: 12px;
		gap: 14px;
	}
	section {
		gap: 6px;
	}
	.wrap-row {
		flex-wrap: wrap;
		gap: 6px;
	}
	.seg button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		flex: none;
	}
	.log {
		list-style: none;
		margin: 0;
		padding: 0;
		max-height: 60dvh;
		overflow: auto;
	}
	.log li {
		gap: 6px;
		padding: 5px 0;
		border-bottom: 1px solid var(--line);
	}
</style>
