import { persisted } from '../storage.svelte';
import { uid } from '../rng';
import { players } from '../players.svelte';
import { pairRound, makePods, standings, type Round, type Result } from './swiss';

export type EventData = {
	id: string;
	name: string;
	created: number;
	ids: string[];
	/** Name snapshot so history survives roster edits. */
	names: Record<string, string>;
	totalRounds: number;
	/** Draft pods in seat order (max 8 per pod). */
	pods: string[][] | null;
	rounds: Round[];
	dropped: string[];
	timerMin: number;
	/** Epoch ms when the running timer hits zero. */
	timerEnd: number | null;
	/** Remaining ms while paused. */
	timerLeft: number | null;
	done: boolean;
};

export type EventSetup = Pick<EventData, 'name' | 'ids' | 'totalRounds' | 'timerMin'>;

const store = persisted<{ list: EventData[]; active: string | null }>('mb:events', { list: [], active: null });

export const events = {
	get list() {
		return store.v.list.toSorted((a, b) => b.created - a.created);
	},
	get active(): EventData | undefined {
		return store.v.list.find((e) => e.id === store.v.active);
	},
	get(id: string) {
		return store.v.list.find((e) => e.id === id);
	},
	setActive(id: string | null) {
		store.v.active = id;
	},
	create(s: EventSetup) {
		const e: EventData = {
			id: uid(),
			name: s.name.trim() || 'Event',
			created: Date.now(),
			ids: s.ids,
			names: Object.fromEntries(s.ids.map((id) => [id, players.name(id)])),
			totalRounds: s.totalRounds,
			pods: makePods(s.ids),
			rounds: [],
			dropped: [],
			timerMin: s.timerMin,
			timerEnd: null,
			timerLeft: null,
			done: false
		};
		players.touch(s.ids);
		store.v.list.push(e);
		store.v.active = e.id;
		return e;
	},
	remove(id: string) {
		store.v.list = store.v.list.filter((e) => e.id !== id);
		if (store.v.active === id) store.v.active = null;
	},
	reseat(e: EventData) {
		if (e.rounds.length === 0) e.pods = makePods(e.ids);
	},
	nextRound(e: EventData) {
		e.rounds.push(pairRound(e.ids, e.rounds, e.dropped));
		resetTimer(e);
	},
	/** Throw away the current round's pairings and pair again (only if no results). */
	repair(e: EventData) {
		const cur = e.rounds.at(-1);
		if (!cur || cur.some((m) => m.b && m.r)) return;
		e.rounds.pop();
		e.rounds.push(pairRound(e.ids, e.rounds, e.dropped));
	},
	report(e: EventData, round: number, match: number, r: Result | null) {
		e.rounds[round][match].r = r;
	},
	toggleDrop(e: EventData, id: string) {
		e.dropped = e.dropped.includes(id) ? e.dropped.filter((x) => x !== id) : [...e.dropped, id];
	},
	finish(e: EventData) {
		e.done = true;
		e.timerEnd = e.timerLeft = null;
		if (store.v.active === e.id) store.v.active = null;
	},
	standings(e: EventData) {
		return standings(e.ids, e.rounds, e.dropped);
	},
	timer: {
		start(e: EventData) {
			const left = e.timerLeft ?? e.timerMin * 60_000;
			e.timerEnd = Date.now() + left;
			e.timerLeft = null;
		},
		pause(e: EventData) {
			if (e.timerEnd == null) return;
			e.timerLeft = e.timerEnd - Date.now();
			e.timerEnd = null;
		},
		reset: (e: EventData) => resetTimer(e),
		add(e: EventData, ms: number) {
			if (e.timerEnd != null) e.timerEnd += ms;
			else e.timerLeft = (e.timerLeft ?? e.timerMin * 60_000) + ms;
		}
	}
};

function resetTimer(e: EventData) {
	e.timerEnd = null;
	e.timerLeft = null;
}

export const roundComplete = (r: Round | undefined) => !!r && r.every((m) => m.r);
