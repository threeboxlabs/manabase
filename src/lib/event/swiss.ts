import { shuffle, chunkEven } from '../rng';

/** Games won by a, by b, and drawn games. */
export type Result = { a: number; b: number; d: number };
/** b === null means a bye for a. */
export type Match = { a: string; b: string | null; r: Result | null };
export type Round = Match[];

export type Standing = {
	id: string;
	rank: number;
	mp: number;
	w: number;
	l: number;
	d: number;
	omw: number;
	gw: number;
	ogw: number;
	byes: number;
	dropped: boolean;
};

export const BYE: Result = { a: 2, b: 0, d: 0 };

/** Suggested Swiss rounds for a field size. */
export const suggestedRounds = (n: number) => (n < 2 ? 0 : Math.ceil(Math.log2(n)));

/** Split a field into draft pods of at most `max`, balanced, randomly seated. */
export function makePods(ids: string[], max = 8): string[][] {
	const k = Math.max(1, Math.ceil(ids.length / max));
	return chunkEven(shuffle(ids), k);
}

const floor33 = (x: number) => Math.max(1 / 3, x);

export function standings(ids: string[], rounds: Round[], dropped: string[] = []): Standing[] {
	type Acc = { mp: number; gp: number; games: number; played: number; w: number; l: number; d: number; byes: number; opps: string[] };
	const acc = new Map<string, Acc>(
		ids.map((id) => [id, { mp: 0, gp: 0, games: 0, played: 0, w: 0, l: 0, d: 0, byes: 0, opps: [] }])
	);

	for (const round of rounds)
		for (const m of round) {
			const A = acc.get(m.a);
			if (!A) continue;
			if (m.b === null) {
				A.byes++;
				A.w++;
				A.mp += 3;
				A.gp += 6;
				A.games += 2;
				A.played++;
				continue;
			}
			const B = acc.get(m.b);
			if (!B || !m.r) continue;
			const { a, b, d } = m.r;
			const games = a + b + d;
			A.played++;
			B.played++;
			A.opps.push(m.b);
			B.opps.push(m.a);
			A.games += games;
			B.games += games;
			A.gp += 3 * a + d;
			B.gp += 3 * b + d;
			if (a > b) (A.w++, B.l++, (A.mp += 3));
			else if (b > a) (B.w++, A.l++, (B.mp += 3));
			else (A.d++, B.d++, A.mp++, B.mp++);
		}

	const mw = (x: Acc) => (x.played ? floor33(x.mp / (3 * x.played)) : 0);
	const gw = (x: Acc) => (x.games ? floor33(x.gp / (3 * x.games)) : 0);
	const avg = (xs: number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : 0);

	const rows = ids.map((id) => {
		const x = acc.get(id)!;
		return {
			id,
			rank: 0,
			mp: x.mp,
			w: x.w,
			l: x.l,
			d: x.d,
			byes: x.byes,
			gw: gw(x),
			omw: avg(x.opps.map((o) => mw(acc.get(o)!))),
			ogw: avg(x.opps.map((o) => gw(acc.get(o)!))),
			dropped: dropped.includes(id)
		};
	});

	rows.sort((p, q) => q.mp - p.mp || q.omw - p.omw || q.gw - p.gw || q.ogw - p.ogw);
	rows.forEach((r, i) => {
		const prev = rows[i - 1];
		const tied = prev && prev.mp === r.mp && prev.omw === r.omw && prev.gw === r.gw && prev.ogw === r.ogw;
		r.rank = tied ? prev.rank : i + 1;
	});
	return rows;
}

function history(rounds: Round[]) {
	const met = new Set<string>();
	const byes = new Set<string>();
	for (const round of rounds)
		for (const m of round) {
			if (m.b === null) byes.add(m.a);
			else met.add(key(m.a, m.b));
		}
	return { met, byes };
}
const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/**
 * Pair a list (already in priority order) top-down, avoiding rematches,
 * with backtracking. Returns null if impossible.
 */
function pairUp(list: string[], met: Set<string>, budget = { n: 50_000 }): [string, string][] | null {
	if (list.length === 0) return [];
	if (--budget.n < 0) return null;
	const [p, ...rest] = list;
	for (let i = 0; i < rest.length; i++) {
		const q = rest[i];
		if (met.has(key(p, q))) continue;
		const sub = pairUp([...rest.slice(0, i), ...rest.slice(i + 1)], met, budget);
		if (sub) return [[p, q], ...sub];
	}
	return null;
}

/**
 * Pair the next Swiss round. Players are grouped by match points (random
 * within a group), paired top-down avoiding rematches; the lowest-ranked
 * player without a bye gets it when the field is odd.
 */
export function pairRound(ids: string[], rounds: Round[], dropped: string[] = []): Round {
	const active = ids.filter((id) => !dropped.includes(id));
	const { met, byes } = history(rounds);
	const pts = new Map(standings(ids, rounds).map((s) => [s.id, s.mp]));
	const order = shuffle(active).sort((a, b) => pts.get(b)! - pts.get(a)!);

	const tryPair = (avoidRematch: boolean): Round | null => {
		const seen = avoidRematch ? met : new Set<string>();
		if (order.length % 2 === 0) {
			const pairs = pairUp(order, seen);
			return pairs && pairs.map(([a, b]) => ({ a, b, r: null }));
		}
		// Bye candidates from the bottom; prefer those who haven't had one.
		const candidates = [...order].reverse();
		candidates.sort((a, b) => Number(byes.has(a)) - Number(byes.has(b)));
		for (const bye of candidates) {
			const pairs = pairUp(order.filter((x) => x !== bye), seen);
			if (pairs) return [...pairs.map(([a, b]) => ({ a, b, r: null })), { a: bye, b: null, r: BYE }];
		}
		return null;
	};

	return tryPair(true) ?? tryPair(false)!;
}

export const pct = (x: number) => (x * 100).toFixed(1);
