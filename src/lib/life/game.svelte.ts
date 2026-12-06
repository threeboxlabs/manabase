import { persisted } from '../storage.svelte';
import { players } from '../players.svelte';
import { randInt } from '../rng';

export type Seat = {
	name: string;
	color: number;
	life: number;
	/** Misc counters: poison, energy, exp, rad, tax, tax2. */
	c: Record<string, number>;
	/** cmd[src] = [commander, partner] damage taken from seat `src`. */
	cmd: [number, number][];
	partner: boolean;
};
export type LogEntry = { t: number; seat: number; text: string };
export type Layout = 'auto' | 'rows' | 'sides';
export type Game = {
	seats: Seat[];
	start: number;
	commander: boolean;
	layout: Layout;
	monarch: number | null;
	initiative: number | null;
	day: 'day' | 'night' | null;
	started: number;
	log: LogEntry[];
};
/** `slots[i]` is the setup slot (colour and default name) placed at board position i. */
export type LifeConfig = { count: number; start: number; commander: boolean; ids: string[]; slots?: number[] };

export const COLORS = ['#3d6ea8', '#a83c3c', '#2e7d50', '#6c4ea0', '#a87a2c', '#2a8586', '#55515e', '#a6507c'];

export const COUNTERS: { k: string; label: string; step?: number; lethal?: number; partnerOnly?: boolean }[] = [
	{ k: 'poison', label: 'Poison', lethal: 10 },
	{ k: 'energy', label: 'Energy' },
	{ k: 'exp', label: 'Experience' },
	{ k: 'rad', label: 'Rad' },
	{ k: 'tax', label: 'Cmdr tax', step: 2 },
	{ k: 'tax2', label: 'Partner tax', step: 2, partnerOnly: true }
];

const game = persisted<Game | null>('mb:game', null);

/** Transient UI state — not persisted. */
export const ui = $state({
	/** Running life change per seat for the delta bubble. */
	delta: {} as Record<number, number>,
	rolls: null as number[] | null,
	/** Seat currently lit by the first-player picker. */
	lit: null as number | null,
	picking: false,
	canUndo: false,
	/** Arrange mode: tap two seats to swap them. */
	arrange: false,
	/** First seat tapped in arrange mode. */
	pick: null as number | null
});

const undoStack: string[] = [];
type Burst = { seat: number; label: string; delta: number; value: number; timer: ReturnType<typeof setTimeout> };
const bursts = new Map<string, Burst>();
const BURST_MS = 2000;

function snapshot() {
	if (!game.v) return;
	undoStack.push(JSON.stringify($state.snapshot(game.v)));
	if (undoStack.length > 200) undoStack.shift();
	ui.canUndo = true;
}

/** Group rapid taps on one field into a single undo step + log line. */
function track(seat: number, field: string, label: string, n: number, value: number) {
	const k = `${seat}:${field}`;
	let b = bursts.get(k);
	if (!b) {
		const seatHasOpen = [...bursts.values()].some((x) => x.seat === seat);
		if (!seatHasOpen) snapshot();
		b = { seat, label, delta: 0, value, timer: 0 as never };
		bursts.set(k, b);
	}
	b.delta += n;
	b.value = value;
	clearTimeout(b.timer);
	b.timer = setTimeout(() => close(k), BURST_MS);
}

function close(k: string) {
	const b = bursts.get(k);
	if (!b) return;
	bursts.delete(k);
	if (k.endsWith(':life')) delete ui.delta[b.seat];
	if (b.delta && game.v) {
		const s = b.delta > 0 ? `+${b.delta}` : `−${-b.delta}`;
		game.v.log.push({ t: Date.now(), seat: b.seat, text: `${b.label}${s} → ${b.value}` });
		if (game.v.log.length > 500) game.v.log.shift();
	}
}

function changeLife(i: number, n: number) {
	const s = game.v!.seats[i];
	s.life += n;
	ui.delta[i] = (ui.delta[i] ?? 0) + n;
	track(i, 'life', '', n, s.life);
}

export const life = {
	get game() {
		return game.v;
	},
	start(c: LifeConfig) {
		players.touch(c.ids.filter(Boolean));
		game.v = {
			seats: Array.from({ length: c.count }, (_, i) => ({
				name: (c.ids[i] && players.get(c.ids[i])?.name) || `P${(c.slots?.[i] ?? i) + 1}`,
				color: (c.slots?.[i] ?? i) % COLORS.length,
				life: c.start,
				c: {},
				cmd: Array.from({ length: c.count }, () => [0, 0] as [number, number]),
				partner: false
			})),
			start: c.start,
			commander: c.commander,
			layout: game.v?.layout ?? 'auto',
			monarch: null,
			initiative: null,
			day: null,
			started: Date.now(),
			log: []
		};
		this.clearTransient();
	},
	/** Same seats, fresh totals. */
	reset() {
		const g = game.v;
		if (!g) return;
		snapshot();
		for (const s of g.seats) {
			s.life = g.start;
			s.c = {};
			s.cmd = s.cmd.map(() => [0, 0]);
		}
		g.monarch = g.initiative = null;
		g.day = null;
		g.log.push({ t: Date.now(), seat: -1, text: 'Game reset' });
		g.started = Date.now();
		this.clearTransient(false);
	},
	end() {
		game.v = null;
		this.clearTransient();
	},
	clearTransient(clearUndo = true) {
		for (const b of bursts.values()) clearTimeout(b.timer);
		bursts.clear();
		ui.delta = {};
		ui.rolls = null;
		ui.lit = null;
		ui.arrange = false;
		ui.pick = null;
		if (clearUndo) {
			undoStack.length = 0;
			ui.canUndo = false;
		}
	},
	life(i: number, n: number) {
		changeLife(i, n);
	},
	/** Commander damage to seat `i` from seat `src` (which: 0 = commander, 1 = partner). Also changes life. */
	cmd(i: number, src: number, which: 0 | 1, n: number) {
		const s = game.v!.seats[i];
		const next = Math.max(0, s.cmd[src][which] + n);
		const d = next - s.cmd[src][which];
		if (!d) return;
		s.cmd[src][which] = next;
		const from = game.v!.seats[src].name + (which ? ' (partner)' : '');
		track(i, `cmd${src}.${which}`, `Cmdr dmg from ${from} `, d, next);
		changeLife(i, -d);
	},
	counter(i: number, k: string, n: number, label: string) {
		const s = game.v!.seats[i];
		const next = Math.max(0, (s.c[k] ?? 0) + n);
		if (next === (s.c[k] ?? 0)) return;
		s.c[k] = next;
		track(i, `c.${k}`, `${label} `, n, next);
	},
	undo() {
		const prev = undoStack.pop();
		if (!prev) return;
		for (const b of bursts.values()) clearTimeout(b.timer);
		bursts.clear();
		ui.delta = {};
		game.v = JSON.parse(prev);
		ui.canUndo = undoStack.length > 0;
	},
	setMarker(kind: 'monarch' | 'initiative', i: number | null) {
		const g = game.v!;
		g[kind] = g[kind] === i ? null : i;
		if (g[kind] != null) g.log.push({ t: Date.now(), seat: i!, text: `Took the ${kind}` });
	},
	cycleDay() {
		const g = game.v!;
		g.day = g.day === null ? 'day' : g.day === 'day' ? 'night' : null;
	},
	rollAll(sides = 20) {
		const n = game.v!.seats.length;
		// Reroll ties for the top spot so there's always a single winner.
		let rolls: number[];
		do rolls = Array.from({ length: n }, () => randInt(sides) + 1);
		while (rolls.filter((r) => r === Math.max(...rolls)).length > 1);
		ui.rolls = rolls;
		ui.lit = rolls.indexOf(Math.max(...rolls));
	},
	/** Clear roll results / first-player highlight (any tap on the board). */
	dismiss() {
		if (ui.picking) return;
		ui.rolls = null;
		ui.lit = null;
	},
	/**
	 * Move players between board positions: the player at seat `from[k]` moves
	 * to seat k. Positions keep the layout's orientation; everything that refers
	 * to a seat (commander damage, markers, history) follows its player.
	 */
	permute(from: number[]) {
		const g = game.v!;
		if (from.every((f, k) => f === k)) return;
		snapshot();
		const old = $state.snapshot(g.seats);
		const to = [] as number[];
		from.forEach((f, k) => (to[f] = k));
		g.seats = from.map((f) => ({ ...old[f], cmd: from.map((src) => old[f].cmd[src]) }));
		if (g.monarch != null) g.monarch = to[g.monarch];
		if (g.initiative != null) g.initiative = to[g.initiative];
		for (const e of g.log) if (e.seat >= 0) e.seat = to[e.seat];
		ui.delta = {};
		ui.lit = null;
		ui.rolls = null;
	},
	/** Swap two seats' players. */
	swap(i: number, j: number) {
		if (i === j) return;
		const from = game.v!.seats.map((_, k) => (k === i ? j : k === j ? i : k));
		this.permute(from);
	},
	/** Arrange mode tap: first tap picks a seat, second swaps with it. */
	arrangeTap(i: number) {
		if (ui.pick === null) ui.pick = i;
		else {
			this.swap(ui.pick, i);
			ui.pick = null;
		}
	},
	setArrange(on: boolean, pick: number | null = null) {
		ui.arrange = on;
		ui.pick = pick;
	},
	pickFirst() {
		const n = game.v!.seats.length;
		if (ui.picking) return;
		const winner = randInt(n);
		const steps = n * 3 + winner + 1;
		ui.picking = true;
		let i = 0;
		const tick = () => {
			ui.lit = i % n;
			if (++i < steps) setTimeout(tick, 40 + (i / steps) ** 3 * 260);
			else {
				ui.picking = false;
				game.v!.log.push({ t: Date.now(), seat: winner, text: 'Goes first' });
			}
		};
		tick();
	}
};

export function isDead(s: Seat) {
	return s.life <= 0 || (s.c.poison ?? 0) >= 10 || s.cmd.some(([a, b]) => a >= 21 || b >= 21);
}
