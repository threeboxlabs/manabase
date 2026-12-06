<script lang="ts">
	import { events, type EventData } from './events.svelte';
	import Icon from '../ui/Icon.svelte';

	let { e }: { e: EventData } = $props();

	let now = $state(Date.now());
	const running = $derived(e.timerEnd != null);
	const left = $derived(running ? e.timerEnd! - now : (e.timerLeft ?? e.timerMin * 60_000));
	const over = $derived(left <= 0);

	$effect(() => {
		if (!running) return;
		const id = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(id);
	});

	let buzzed = false;
	$effect(() => {
		if (running && over && !buzzed) {
			buzzed = true;
			navigator.vibrate?.([300, 150, 300]);
		}
		if (!over) buzzed = false;
	});

	function fmt(ms: number) {
		const s = Math.floor(Math.abs(ms) / 1000);
		return `${ms < 0 ? '+' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	}
</script>

<div class="timer card row" class:over class:running>
	<button class="time" onclick={() => (running ? events.timer.pause(e) : events.timer.start(e))}>
		<Icon name={running ? 'pause' : 'play'} size={18} />
		<span>{over ? 'Time · ' : ''}{fmt(over ? -left : left)}</span>
	</button>
	<button class="btn sm ghost" onclick={() => events.timer.add(e, 60_000)}>+1m</button>
	<button class="btn sm ghost icon" aria-label="Reset timer" onclick={() => events.timer.reset(e)}><Icon name="reset" size={16} /></button>
</div>

<style>
	.timer {
		padding: 4px 4px 4px 0;
	}
	.time {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 4px 12px;
		border: 0;
		background: none;
		font-size: 1.7rem;
		font-weight: 700;
		text-align: left;
	}
	.timer:not(.running) .time {
		color: var(--fg2);
	}
	.over .time {
		color: var(--bad);
	}
</style>
