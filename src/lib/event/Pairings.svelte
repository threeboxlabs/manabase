<script lang="ts">
	import { events, type EventData } from './events.svelte';
	import type { Result } from './swiss';

	let { e, round, editable = true }: { e: EventData; round: number; editable?: boolean } = $props();

	const matches = $derived(e.rounds[round] ?? []);
	let open = $state<number | null>(null);

	const BO3: [number, number, number][] = [[2, 0, 0], [2, 1, 0], [1, 0, 0], [1, 1, 0], [0, 0, 0], [0, 1, 0], [1, 2, 0], [0, 2, 0]];
	const chipLabel = ([a, b, d]: number[]) => (d ? 'Draw' : a === b ? (a ? '1-1' : 'ID') : `${a}-${b}`);
	const score = (r: Result | null) => (r ? `${r.a}-${r.b}${r.d ? `-${r.d}` : ''}` : '–');

	function set(i: number, [a, b, d]: number[]) {
		events.report(e, round, i, { a, b, d });
		open = null;
	}
</script>

<ul class="card">
	{#each matches as m, i (i)}
		{@const A = m.r && m.r.a > m.r.b}
		{@const B = m.r && m.r.b > m.r.a}
		<li>
			{#if m.b === null}
				<div class="match bye">
					<span class="t muted">—</span>
					<span class="p">{e.names[m.a]}</span>
					<span class="s muted">Bye</span>
					<span class="p"></span>
				</div>
			{:else}
				<button class="match" class:pending={!m.r} disabled={!editable} onclick={() => (open = open === i ? null : i)}>
					<span class="t muted">{i + 1}</span>
					<span class="p ellipsis" class:win={A}>{e.names[m.a]}</span>
					<span class="s">{score(m.r)}</span>
					<span class="p r ellipsis" class:win={B}>{e.names[m.b]}</span>
				</button>
				{#if open === i}
					<div class="chips">
						{#each BO3 as c (c.join())}
							<button
								aria-pressed={!!m.r && m.r.a === c[0] && m.r.b === c[1] && m.r.d === c[2]}
								onclick={() => set(i, c)}>{chipLabel(c)}</button
							>
						{/each}
						{#if m.r}<button class="clear" onclick={() => (events.report(e, round, i, null), (open = null))}>Clear</button>{/if}
					</div>
				{/if}
			{/if}
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	.match {
		width: 100%;
		display: grid;
		grid-template-columns: 1.6em 1fr auto 1fr;
		align-items: center;
		gap: 8px;
		min-height: 50px;
		padding: 0 12px 0 8px;
		border: 0;
		background: none;
		text-align: left;
	}
	.match:disabled {
		cursor: default;
		opacity: 1;
	}
	.t {
		font-size: 0.8rem;
		text-align: center;
	}
	.s {
		min-width: 3.4em;
		text-align: center;
		font-weight: 700;
		padding: 3px 6px;
		border-radius: 6px;
		background: var(--bg3);
	}
	.pending .s {
		color: var(--fg2);
		background: none;
		border: 1px dashed var(--line);
	}
	.r {
		text-align: right;
	}
	.win {
		font-weight: 700;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 0 10px 10px;
	}
	.chips button {
		flex: 1 0 52px;
		min-height: 40px;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: var(--bg3);
		font-weight: 650;
	}
	.chips button[aria-pressed='true'] {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-fg);
	}
	.chips .clear {
		color: var(--bad);
	}
</style>
