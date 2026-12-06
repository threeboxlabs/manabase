<script lang="ts">
	import { life, ui } from './game.svelte';
	import { boardLayout } from './layouts';
	import Panel from './Panel.svelte';
	import Menu from './Menu.svelte';
	import Icon from '../ui/Icon.svelte';

	const g = $derived(life.game!);
	let w = $state(0);
	let h = $state(0);
	const L = $derived(boardLayout(g.seats.length, g.layout, w > h));
	let menu = $state<HTMLDialogElement>();

	// Keep the screen awake and force dark chrome while the board is up.
	$effect(() => {
		document.documentElement.dataset.board = '';
		let lock: WakeLockSentinel | undefined;
		const req = async () => {
			try {
				lock = await navigator.wakeLock?.request('screen');
			} catch {
				// unsupported or denied
			}
		};
		const vis = () => document.visibilityState === 'visible' && req();
		req();
		document.addEventListener('visibilitychange', vis);
		return () => {
			delete document.documentElement.dataset.board;
			document.removeEventListener('visibilitychange', vis);
			lock?.release();
		};
	});
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} />

<div
	class="board"
	style:grid-template-areas={L.areas.map((a) => `"${a}"`).join(' ')}
	style:grid-template-columns={L.cols}
	style:grid-template-rows={L.rows}
>
	{#each g.seats as _, i (i)}
		<Panel {i} rot={L.rot[i]} />
	{/each}
	{#if ui.rolls || (ui.lit !== null && !ui.arrange)}
		<!-- Any tap on the board clears roll results / first-player highlight. -->
		<button class="catch" aria-label="Dismiss" onclick={() => life.dismiss()}></button>
	{/if}
	{#if ui.arrange}
		<button class="hub done" style:top="{L.hub ?? 50}%" onclick={() => life.setArrange(false)}>Done</button>
	{:else}
		<button class="hub" style:top="{L.hub ?? 50}%" aria-label="Game menu" onclick={() => menu?.showModal()}>
			<Icon name={g.day === 'day' ? 'sun' : g.day === 'night' ? 'moon' : 'grid'} size={22} />
		</button>
	{/if}
</div>

<Menu bind:dialog={menu} layout={L} />

<style>
	.board {
		position: relative;
		height: 100dvh;
		display: grid;
		gap: 4px;
		padding: max(4px, env(safe-area-inset-top)) max(4px, env(safe-area-inset-right))
			max(4px, env(safe-area-inset-bottom)) max(4px, env(safe-area-inset-left));
		background: #000;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}
	.hub {
		position: absolute;
		left: 50%;
		translate: -50% -50%;
		z-index: 5;
		width: 48px;
		height: 48px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		border: 3px solid #000;
		background: #222228;
		color: #fff;
	}
	.hub:active {
		background: #3a3a44;
	}
	.hub.done {
		width: auto;
		padding: 0 18px;
		border-radius: 24px;
		background: #fff;
		color: #000;
		font-weight: 750;
	}
	.catch {
		position: absolute;
		inset: 0;
		z-index: 4;
		border: 0;
		padding: 0;
		background: none;
	}
</style>
