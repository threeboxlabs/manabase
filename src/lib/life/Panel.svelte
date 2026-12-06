<script lang="ts">
	import { life, ui, COLORS, COUNTERS, isDead } from './game.svelte';
	import { players } from '../players.svelte';
	import Icon from '../ui/Icon.svelte';
	import Die from '../ui/Die.svelte';

	let { i, rot }: { i: number; rot: number } = $props();

	const g = $derived(life.game!);
	const s = $derived(g.seats[i]);
	const dead = $derived(isDead(s));
	const delta = $derived(ui.delta[i]);

	let sheet = $state<null | 'cmd' | 'counters' | 'seat'>(null);
	$effect(() => {
		if (ui.arrange) sheet = null;
	});

	const SHORT: Record<string, string> = { poison: 'PSN', energy: 'NRG', exp: 'EXP', rad: 'RAD', tax: 'TAX', tax2: 'TAX²' };
	const badges = $derived(COUNTERS.filter((c) => (s.c[c.k] ?? 0) > 0).map((c) => ({ ...c, v: s.c[c.k] })));
	const maxCmd = $derived(Math.max(0, ...s.cmd.flat()));

	// --- press & hold: tap = ±1, hold = ±10 repeating ---
	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	let repeat: ReturnType<typeof setInterval> | undefined;
	let held = false;

	function down(e: PointerEvent, dir: 1 | -1) {
		if (e.button !== 0) return;
		(e.currentTarget as Element).setPointerCapture?.(e.pointerId);
		held = false;
		clearTimers();
		holdTimer = setTimeout(() => {
			held = true;
			bump(dir * 10);
			repeat = setInterval(() => bump(dir * 10), 600);
		}, 450);
	}
	function up(dir: 1 | -1) {
		if (!held && holdTimer) bump(dir);
		clearTimers();
	}
	function clearTimers() {
		clearTimeout(holdTimer);
		clearInterval(repeat);
		holdTimer = repeat = undefined;
	}
	function bump(n: number) {
		life.life(i, n);
		navigator.vibrate?.(held ? 20 : 8);
	}
	const key = (e: MouseEvent, dir: 1 | -1) => e.detail === 0 && bump(dir); // keyboard activation
</script>

<div class="cell" style:grid-area={'abcdef'[i]} style:--c={COLORS[s.color]} class:dead class:lit={ui.lit === i}>
	<div class="inner" class:sideways={rot % 180 !== 0} style:--rot="{rot}deg">
		{#if !sheet}
			<header>
				<button class="name ellipsis" onclick={() => (sheet = g.commander ? 'cmd' : 'counters')}>
					{s.name}
				</button>
				{#if g.monarch === i}<span class="mk" title="Monarch"><Icon name="crown" size="1em" /></span>{/if}
				{#if g.initiative === i}<span class="mk" title="Initiative"><Icon name="flag" size="1em" /></span>{/if}
				<span class="grow"></span>
				<button class="more" aria-label="Counters for {s.name}" onclick={() => (sheet = g.commander ? 'cmd' : 'counters')}>
					<Icon name="more" size="1.2em" />
				</button>
			</header>

			<div class="zones">
				<button
					class="zone minus"
					aria-label="Lose life"
					onpointerdown={(e) => down(e, -1)}
					onpointerup={() => up(-1)}
					onpointercancel={clearTimers}
					onclick={(e) => key(e, -1)}
					oncontextmenu={(e) => e.preventDefault()}><Icon name="minus" size="1em" /></button
				>
				<button
					class="zone plus"
					aria-label="Gain life"
					onpointerdown={(e) => down(e, 1)}
					onpointerup={() => up(1)}
					onpointercancel={clearTimers}
					onclick={(e) => key(e, 1)}
					oncontextmenu={(e) => e.preventDefault()}><Icon name="plus" size="1em" /></button
				>
			</div>

			<div class="life" aria-live="polite">
				{#if dead}<span class="skull"><Icon name="skull" size="0.35em" /></span>{/if}
				{s.life}
				{#if delta}<span class="delta" class:neg={delta < 0}>{delta > 0 ? '+' : '−'}{Math.abs(delta)}</span>{/if}
			</div>

			{#if badges.length || maxCmd}
				<footer>
					{#if maxCmd}<button class="badge" class:hot={maxCmd >= 21} onclick={() => (sheet = 'cmd')}>CMD {maxCmd}</button>{/if}
					{#each badges as b (b.k)}
						<button class="badge" class:hot={b.lethal && b.v >= b.lethal} onclick={() => (sheet = 'counters')}>
							{SHORT[b.k]} {b.v}
						</button>
					{/each}
				</footer>
			{/if}

			{#if ui.rolls}
				<div class="roll" class:win={ui.lit === i}>
					<div class="die"><Die sides={20} value={ui.rolls[i]} win={ui.lit === i} /></div>
					{#if ui.lit === i}<span>High roll</span>{/if}
				</div>
			{:else if ui.lit === i && !ui.picking}
				<div class="first">Goes first</div>
			{/if}
			{#if ui.arrange}
				<button class="arrange" class:picked={ui.pick === i} onclick={() => life.arrangeTap(i)}>
					<span class="aname ellipsis">{s.name}</span>
					<span class="ahint">{ui.pick === null ? 'Tap to move' : ui.pick === i ? 'Tap another seat' : 'Swap here'}</span>
				</button>
			{/if}
		{:else}
			<div class="sheet">
				<nav>
					{#if g.commander}<button aria-pressed={sheet === 'cmd'} onclick={() => (sheet = 'cmd')}>Cmdr</button>{/if}
					<button aria-pressed={sheet === 'counters'} onclick={() => (sheet = 'counters')}>Counters</button>
					<button aria-pressed={sheet === 'seat'} onclick={() => (sheet = 'seat')}>Seat</button>
					<span class="grow"></span>
					<span class="lifesm">{s.life}</span>
					<button class="close" aria-label="Close" onclick={() => (sheet = null)}><Icon name="x" size="1.1em" /></button>
				</nav>
				<div class="body">
					{#if sheet === 'cmd'}
						{#each g.seats as o, j (j)}
							{#if j !== i}
								{#each o.partner ? [0, 1] : [0] as w (w)}
									{@render stepper(
										o.name + (w ? ' ②' : ''),
										s.cmd[j][w],
										(n) => life.cmd(i, j, w as 0 | 1, n),
										COLORS[o.color],
										s.cmd[j][w] >= 21
									)}
								{/each}
							{/if}
						{/each}
					{:else if sheet === 'counters'}
						{#each COUNTERS as c (c.k)}
							{#if (!c.k.startsWith('tax') || g.commander) && (!c.partnerOnly || s.partner)}
								{@render stepper(
									c.label,
									s.c[c.k] ?? 0,
									(n) => life.counter(i, c.k, n * (c.step ?? 1), c.label),
									null,
									!!c.lethal && (s.c[c.k] ?? 0) >= c.lethal
								)}
							{/if}
						{/each}
					{:else}
						<label class="srow">
							<span>Name</span>
							<input class="grow" bind:value={s.name} list="mb-roster" enterkeyhint="done" />
						</label>
						<div class="swatches">
							{#each COLORS as c, ci (c)}
								<button
									style:background={c}
									aria-label="Color {ci + 1}"
									aria-pressed={s.color === ci}
									onclick={() => (s.color = ci)}
								></button>
							{/each}
						</div>
						<div class="srow">
							<button class="tog" onclick={() => ((sheet = null), life.setArrange(true, i))}>
								<Icon name="shuffle" size="1em" />Move seat
							</button>
							{#if g.commander}
								<button class="tog" aria-pressed={s.partner} onclick={() => (s.partner = !s.partner)}>Partner</button>
							{/if}
						</div>
						<datalist id="mb-roster">
							{#each players.list as p (p.id)}<option value={p.name}></option>{/each}
						</datalist>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>

{#snippet stepper(label: string, v: number, change: (n: number) => void, dot: string | null, hot: boolean)}
	<div class="srow" class:hot>
		{#if dot}<i style:background={dot}></i>{/if}
		<span class="grow ellipsis">{label}</span>
		<button class="st" aria-label="Decrease {label}" onclick={() => change(-1)}><Icon name="minus" size="1em" /></button>
		<b>{v}</b>
		<button class="st" aria-label="Increase {label}" onclick={() => change(1)}><Icon name="plus" size="1em" /></button>
	</div>
{/snippet}

<style>
	.cell {
		position: relative;
		container-type: size;
		overflow: hidden;
		background: var(--c);
		border-radius: 14px;
		transition:
			filter 0.2s,
			box-shadow 0.1s;
	}
	.cell.dead {
		filter: grayscale(0.85) brightness(0.6);
	}
	.cell.lit {
		box-shadow: inset 0 0 0 5px #fff;
	}

	.inner {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 100cqw;
		height: 100cqh;
		translate: -50% -50%;
		rotate: var(--rot);
		container-type: size;
		color: #fff;
		/* Scale UI text with the panel's short side. */
		font-size: clamp(12px, 7cqmin, 20px);
	}
	.inner.sideways {
		width: 100cqh;
		height: 100cqw;
	}

	button {
		background: none;
		border: 0;
		color: inherit;
		padding: 0;
	}

	header {
		position: absolute;
		inset: 0 0 auto;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.35em 0.4em 0 0.7em;
		pointer-events: none;
	}
	header > * {
		pointer-events: auto;
	}
	.name {
		font-weight: 650;
		max-width: 60%;
		padding: 0.25em 0;
		opacity: 0.92;
	}
	.mk {
		display: inline-flex;
		color: #ffd76a;
	}
	.more {
		padding: 0.25em 0.4em;
		opacity: 0.8;
	}

	.zones {
		position: absolute;
		inset: 0;
		display: flex;
	}
	.zone {
		flex: 1;
		display: flex;
		align-items: center;
		padding: 0 7cqmin;
		font-size: 9cqmin;
		color: rgb(255 255 255 / 0.45);
		touch-action: none;
	}
	.zone.plus {
		justify-content: flex-end;
	}
	.zone:active {
		background: rgb(255 255 255 / 0.08);
	}

	.life {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		font-size: min(52cqh, 32cqw);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1;
		pointer-events: none;
	}
	.skull {
		position: absolute;
		top: 18cqh;
		opacity: 0.8;
	}
	.delta {
		position: absolute;
		top: 14cqh;
		right: 24cqw;
		font-size: 0.28em;
		font-weight: 700;
		padding: 0.1em 0.35em;
		border-radius: 0.4em;
		background: rgb(255 255 255 / 0.22);
	}
	.delta.neg {
		background: rgb(0 0 0 / 0.28);
	}

	footer {
		position: absolute;
		inset: auto 0 0;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.3em;
		padding: 0 0.4em 0.4em;
		pointer-events: none;
	}
	.badge {
		pointer-events: auto;
		font-size: 0.75em;
		font-weight: 700;
		padding: 0.25em 0.55em;
		border-radius: 1em;
		background: rgb(0 0 0 / 0.28);
	}
	.badge.hot,
	.srow.hot b {
		background: #fff;
		color: #000;
	}

	.roll,
	.first {
		position: absolute;
		inset: 0;
		z-index: 3;
		display: grid;
		place-items: center;
		background: rgb(0 0 0 / 0.55);
		font-weight: 800;
		pointer-events: none;
	}
	.roll {
		/* Opaque enough that the life total doesn't show through. */
		background: color-mix(in srgb, var(--c) 30%, #0b0b0e);
		grid-template-rows: 1fr auto;
		padding: 6cqmin 0;
		gap: 2cqmin;
	}
	.roll .die {
		height: 100%;
		aspect-ratio: 1;
		max-height: 80cqh;
		font-size: 1em;
	}
	.roll span {
		font-size: 8cqmin;
		font-weight: 750;
	}
	.roll:not(.win) .die {
		opacity: 0.85;
	}
	.first {
		font-size: 12cqmin;
		background: rgb(0 0 0 / 0.35);
	}

	/* ---- arrange mode ---- */
	.arrange {
		position: absolute;
		inset: 0;
		z-index: 6;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3cqmin;
		background: rgb(0 0 0 / 0.45);
		border: 3px dashed rgb(255 255 255 / 0.5);
		border-radius: 14px;
	}
	.arrange.picked {
		background: rgb(255 255 255 / 0.25);
		border: 4px solid #fff;
	}
	.aname {
		max-width: 90%;
		font-size: min(22cqh, 14cqw);
		font-weight: 800;
	}
	.ahint {
		font-size: 7cqmin;
		opacity: 0.8;
	}

	/* ---- in-panel sheet ---- */
	.sheet {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		background: color-mix(in srgb, var(--c) 35%, #0d0d10);
	}
	.sheet nav {
		display: flex;
		align-items: center;
		gap: 0.2em;
		padding: 0.3em 0.3em 0.3em 0.4em;
		border-bottom: 1px solid rgb(255 255 255 / 0.12);
	}
	.sheet nav button {
		padding: 0.35em 0.6em;
		border-radius: 0.5em;
		font-weight: 600;
		font-size: 0.9em;
		opacity: 0.7;
	}
	.sheet nav button[aria-pressed='true'] {
		opacity: 1;
		background: rgb(255 255 255 / 0.14);
	}
	.lifesm {
		font-weight: 800;
		font-size: 1.1em;
		padding: 0 0.4em;
	}
	.sheet nav .close {
		opacity: 1;
	}
	.body {
		flex: 1;
		overflow: auto;
		padding: 0.3em 0.6em 0.6em;
		overscroll-behavior: contain;
	}
	.srow {
		display: flex;
		align-items: center;
		gap: 0.5em;
		min-height: 2.4em;
	}
	.srow i {
		width: 0.8em;
		height: 0.8em;
		border-radius: 50%;
		flex: none;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.5);
	}
	.srow b {
		min-width: 2em;
		text-align: center;
		border-radius: 0.4em;
		padding: 0.1em 0;
	}
	.st {
		width: 2.2em;
		height: 2.2em;
		display: grid;
		place-items: center;
		border-radius: 0.5em;
		background: rgb(255 255 255 / 0.12);
	}
	.st:active {
		background: rgb(255 255 255 / 0.25);
	}
	.srow input {
		min-height: 2.2em;
		padding: 0 0.5em;
		border-radius: 0.5em;
		border: 1px solid rgb(255 255 255 / 0.25);
		background: rgb(0 0 0 / 0.25);
		color: #fff;
		font-size: max(16px, 1em);
	}
	.swatches {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4em;
		margin: 0.4em 0;
	}
	.swatches button {
		width: 2em;
		height: 2em;
		border-radius: 50%;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.3);
	}
	.swatches button[aria-pressed='true'] {
		box-shadow: 0 0 0 3px #fff;
	}
	.tog {
		display: inline-flex;
		align-items: center;
		gap: 0.4em;
		padding: 0.45em 0.8em !important;
		border-radius: 0.5em;
		background: rgb(255 255 255 / 0.12) !important;
	}
	.tog[aria-pressed='true'] {
		background: #fff !important;
		color: #000;
	}
	.grow {
		flex: 1;
		min-width: 0;
	}
	.ellipsis {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
