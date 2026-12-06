<script lang="ts">
	import { events, roundComplete, type EventData } from './events.svelte';
	import Pairings from './Pairings.svelte';
	import Standings from './Standings.svelte';
	import Timer from './Timer.svelte';
	import Icon from '../ui/Icon.svelte';
	import SiteHeader from '../ui/SiteHeader.svelte';

	let { e, onback }: { e: EventData; onback?: () => void } = $props();

	const live = $derived(!e.done);
	const seating = $derived(live && e.rounds.length === 0);
	const cur = $derived(e.rounds.length - 1);
	const last = $derived(e.rounds.length >= e.totalRounds);
	const ready = $derived(roundComplete(e.rounds[cur]));
	const noResults = $derived(!e.rounds[cur]?.some((m) => m.b && m.r));

	const initialTab = () => (e.done ? 'standings' : 'round');
	let tab = $state<'seats' | 'round' | 'standings'>(initialTab());
	let viewRound = $state(0);
	// Follow the newest round as it's paired.
	$effect(() => {
		viewRound = e.rounds.length - 1;
	});

	let menu = $state<HTMLDialogElement>();

	function advance() {
		if (last) {
			if (confirm('Finish the event?')) {
				events.finish(e);
				tab = 'standings';
			}
		} else events.nextRound(e);
	}
</script>

<div class="stack gap">
	<SiteHeader />
	<header class="row">
		{#if onback}<button class="btn icon ghost" aria-label="Back" onclick={onback}><Icon name="back" /></button>{/if}
		<div class="grow">
			<h2 class="ellipsis">{e.name}</h2>
			<span class="muted small">
				{e.ids.length} players ·
				{#if e.done}Final{:else if seating}Seating{:else}Round {cur + 1} of {e.totalRounds}{/if}
			</span>
		</div>
		<button class="btn icon ghost" aria-label="Event options" onclick={() => menu?.showModal()}><Icon name="more" /></button>
	</header>

	{#if seating}
		{@render seats()}
		<div class="row">
			<button class="btn" onclick={() => events.reseat(e)}><Icon name="shuffle" size={18} />Reshuffle</button>
			<button class="btn primary grow" onclick={() => events.nextRound(e)}>Pair round 1</button>
		</div>
	{:else}
		{#if live && e.timerMin > 0}<Timer {e} />{/if}

		<div class="seg">
			<button aria-pressed={tab === 'round'} onclick={() => (tab = 'round')}>Pairings</button>
			<button aria-pressed={tab === 'standings'} onclick={() => (tab = 'standings')}>Standings</button>
			{#if e.pods}<button aria-pressed={tab === 'seats'} onclick={() => (tab = 'seats')}>Seats</button>{/if}
		</div>

		{#if tab === 'round'}
			{#if e.rounds.length > 1}
				<div class="seg rounds">
					{#each e.rounds as _, r (r)}
						<button aria-pressed={viewRound === r} onclick={() => (viewRound = r)}>R{r + 1}</button>
					{/each}
				</div>
			{/if}
			<Pairings {e} round={viewRound} />
			{#if live}
				<button class="btn primary go" disabled={!ready} onclick={advance}>
					{#if !ready}Waiting on {e.rounds[cur].filter((m) => !m.r).length} result(s){:else if last}Finish event{:else}Pair round {cur + 2}{/if}
				</button>
			{/if}
		{:else if tab === 'standings'}
			<div class="card pad"><Standings {e} editable={live} /></div>
		{:else}
			{@render seats()}
		{/if}
	{/if}
</div>

{#snippet seats()}
	<div class="pods">
		{#each e.pods ?? [] as pod, p (p)}
			<div class="card pad">
				{#if (e.pods?.length ?? 0) > 1}<h2>Pod {p + 1}</h2>{/if}
				<ol>
					{#each pod as id (id)}<li class:muted={e.dropped.includes(id)}>{e.names[id]}</li>{/each}
				</ol>
			</div>
		{/each}
	</div>
{/snippet}

<dialog bind:this={menu} onclick={(ev) => ev.target === menu && menu?.close()}>
	<div class="stack menu">
		{#if live}
			<div class="row">
				<span class="grow">Total rounds</span>
				<button class="btn sm icon" aria-label="Fewer rounds" onclick={() => (e.totalRounds = Math.max(e.rounds.length, 1, e.totalRounds - 1))}>
					<Icon name="minus" size={16} />
				</button>
				<b>{e.totalRounds}</b>
				<button class="btn sm icon" aria-label="More rounds" onclick={() => e.totalRounds++}><Icon name="plus" size={16} /></button>
			</div>
			{#if !seating}
				<button class="btn" disabled={!noResults} onclick={() => (events.repair(e), menu?.close())}>
					<Icon name="shuffle" size={18} />Re-pair this round
				</button>
				<button class="btn" onclick={() => confirm('End the event now with current standings?') && (events.finish(e), (tab = 'standings'), menu?.close())}>
					<Icon name="check" size={18} />End event now
				</button>
			{/if}
		{/if}
		<button class="btn danger" onclick={() => confirm('Delete this event for good?') && (menu?.close(), events.remove(e.id), onback?.())}>
			<Icon name="trash" size={18} />Delete event
		</button>
		<button class="btn ghost" onclick={() => menu?.close()}>Close</button>
	</div>
</dialog>

<style>
	.gap {
		gap: 16px;
	}
	header h2 {
		font-size: 1.25rem;
	}
	.pad {
		padding: 8px 12px;
	}
	.rounds button {
		min-height: 32px;
		min-width: 40px;
		padding: 0 8px;
		font-size: 0.85rem;
	}
	.pods {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 8px;
	}
	ol {
		margin: 4px 0;
		padding-left: 1.8em;
		columns: 2;
		column-gap: 16px;
	}
	li {
		padding: 3px 0;
	}
	.menu {
		padding: 12px;
		min-width: 280px;
	}
</style>
