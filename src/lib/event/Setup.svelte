<script lang="ts">
	import { events } from './events.svelte';
	import { suggestedRounds } from './swiss';
	import PlayerPicker from '../ui/PlayerPicker.svelte';
	import Icon from '../ui/Icon.svelte';
	import SiteHeader from '../ui/SiteHeader.svelte';

	const today = new Date().toLocaleDateString([], { month: 'short', day: 'numeric' });
	let name = $state(`Draft · ${today}`);
	let ids = $state<string[]>([]);
	let roundsTouched = $state<number | null>(null);
	const totalRounds = $derived(roundsTouched ?? Math.max(1, suggestedRounds(ids.length)));
	let timerMin = $state(50);

	const TIMERS = [0, 25, 50, 60];
	const toggle = (id: string) => (ids = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
</script>

<div class="stack gap">
	<SiteHeader />
	<input class="field" bind:value={name} aria-label="Event name" />

	<PlayerPicker selected={ids} ontoggle={toggle} onclear={() => (ids = [])} />

	<div class="opts">
		<div class="stack">
			<span class="label">Rounds</span>
			<div class="row">
				<button class="btn sm icon" aria-label="Fewer rounds" onclick={() => (roundsTouched = Math.max(1, totalRounds - 1))}>
					<Icon name="minus" size={16} />
				</button>
				<b class="num">{totalRounds}</b>
				<button class="btn sm icon" aria-label="More rounds" onclick={() => (roundsTouched = totalRounds + 1)}>
					<Icon name="plus" size={16} />
				</button>
			</div>
		</div>
		<div class="stack">
			<span class="label">Round timer</span>
			<div class="seg">
				{#each TIMERS as t (t)}
					<button aria-pressed={timerMin === t} onclick={() => (timerMin = t)}>{t ? `${t}m` : 'Off'}</button>
				{/each}
			</div>
		</div>
	</div>

	<button class="btn primary go" disabled={ids.length < 2} onclick={() => events.create({ name, ids, totalRounds, timerMin })}>
		{ids.length < 2 ? 'Pick at least 2 players' : `Seat ${ids.length} players`}
	</button>
</div>

<style>
	.gap {
		gap: 24px;
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 14px 24px;
	}
	.num {
		min-width: 2ch;
		text-align: center;
		font-size: 1.2rem;
	}
</style>
