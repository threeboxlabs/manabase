<script lang="ts">
	import { events } from '#lib/event/events.svelte.ts';
	import Active from '#lib/event/Active.svelte';
	import Setup from '#lib/event/Setup.svelte';

	let viewing = $state<string | null>(null);
	const shown = $derived(viewing ? events.get(viewing) : undefined);
	const past = $derived(events.list.filter((e) => e.id !== events.active?.id));

	const winner = (id: string) => {
		const e = events.get(id)!;
		const top = events.standings(e)[0];
		return top ? e.names[top.id] : '';
	};
	const date = (t: number) => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
</script>

<div class="page">
	{#if shown}
		<Active e={shown} onback={() => (viewing = null)} />
	{:else if events.active}
		<Active e={events.active} />
	{:else}
		<Setup />
		{#if past.length}
			<section class="stack">
				<span class="label">Past events</span>
				<ul class="card">
					{#each past as e (e.id)}
						<li>
							<button class="row" onclick={() => (e.done ? (viewing = e.id) : events.setActive(e.id))}>
								<span class="grow">
									<b class="ellipsis">{e.name}</b>
									<span class="muted small">{date(e.created)} · {e.ids.length} players</span>
								</span>
								<span class="small">{e.done ? `🏆 ${winner(e.id)}` : 'Resume'}</span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
</div>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	li button {
		width: 100%;
		padding: 10px 12px;
		border: 0;
		background: none;
		text-align: left;
	}
	li .grow {
		display: flex;
		flex-direction: column;
	}
</style>
