<script lang="ts">
	import { events, type EventData } from './events.svelte';
	import { pct } from './swiss';

	let { e, editable = false }: { e: EventData; editable?: boolean } = $props();

	const rows = $derived(events.standings(e));
</script>

<table>
	<thead>
		<tr>
			<th>#</th>
			<th class="l">Player</th>
			<th>Pts</th>
			<th>W-L-D</th>
			<th>OMW</th>
			<th>GW</th>
			<th class="x">OGW</th>
		</tr>
	</thead>
	<tbody>
		{#each rows as r (r.id)}
			<tr class:dropped={r.dropped}>
				<td>{r.rank}</td>
				<td class="l">
					{#if editable}
						<button
							title={r.dropped ? 'Tap to re-enter' : 'Tap to drop'}
							onclick={() => confirm(`${r.dropped ? 'Re-enter' : 'Drop'} ${e.names[r.id]}?`) && events.toggleDrop(e, r.id)}
							>{e.names[r.id]}</button
						>
					{:else}{e.names[r.id]}{/if}
				</td>
				<td><b>{r.mp}</b></td>
				<td>{r.w}-{r.l}-{r.d}</td>
				<td>{pct(r.omw)}</td>
				<td>{pct(r.gw)}</td>
				<td class="x">{pct(r.ogw)}</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
	}
	th {
		font-size: 0.7rem;
		font-weight: 650;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--fg2);
		padding: 4px;
	}
	td {
		padding: 7px 4px;
		border-top: 1px solid var(--line);
		text-align: center;
	}
	.l {
		text-align: left;
		width: 100%;
	}
	td button {
		border: 0;
		background: none;
		padding: 0;
		text-align: left;
	}
	.dropped td {
		color: var(--fg2);
	}
	.dropped .l {
		text-decoration: line-through;
	}
	@media (max-width: 420px) {
		.x {
			display: none;
		}
	}
</style>
