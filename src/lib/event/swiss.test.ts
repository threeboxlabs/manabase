import { describe, it, expect } from 'vitest';
import { pairRound, standings, makePods, suggestedRounds, type Round } from './swiss';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const key = (a: string, b: string) => [a, b].sort().join('|');

/** Plays a full event with `a` always winning 2-1. */
function simulate(n: number, rounds: number) {
	const field = ids(n);
	const played: Round[] = [];
	for (let r = 0; r < rounds; r++) {
		const round = pairRound(field, played);
		for (const m of round) if (m.b) m.r = { a: 2, b: 1, d: 0 };
		played.push(round);
	}
	return { field, played };
}

describe('pairRound', () => {
	it('pairs everyone exactly once per round', () => {
		for (const n of [2, 3, 4, 7, 8, 9, 16]) {
			const { played } = simulate(n, suggestedRounds(n));
			for (const round of played) {
				const seen = round.flatMap((m) => (m.b ? [m.a, m.b] : [m.a]));
				expect(new Set(seen).size).toBe(n);
				expect(seen.length).toBe(n);
			}
		}
	});

	it('never rematches when avoidable', () => {
		for (let trial = 0; trial < 50; trial++) {
			const { played } = simulate(8, 3);
			const pairs = played.flat().filter((m) => m.b).map((m) => key(m.a, m.b!));
			expect(new Set(pairs).size).toBe(pairs.length);
		}
	});

	it('gives at most one bye per player when avoidable', () => {
		for (let trial = 0; trial < 50; trial++) {
			const { played } = simulate(7, 3);
			const byes = played.flat().filter((m) => !m.b).map((m) => m.a);
			expect(new Set(byes).size).toBe(byes.length);
		}
	});

	it('skips dropped players', () => {
		const field = ids(6);
		const round = pairRound(field, [], ['p0', 'p1']);
		const seen = round.flatMap((m) => [m.a, m.b]).filter(Boolean);
		expect(seen).not.toContain('p0');
		expect(seen.length).toBe(4);
	});

	it('still pairs when rematches are unavoidable', () => {
		const { played } = simulate(2, 3);
		expect(played.every((r) => r.length === 1 && r[0].b)).toBe(true);
	});
});

describe('standings', () => {
	it('computes points and tiebreakers with the 33% floor', () => {
		const rounds: Round[] = [
			[
				{ a: 'A', b: 'B', r: { a: 2, b: 0, d: 0 } },
				{ a: 'C', b: 'D', r: { a: 2, b: 1, d: 0 } }
			],
			[
				{ a: 'A', b: 'C', r: { a: 2, b: 1, d: 0 } },
				{ a: 'B', b: 'D', r: { a: 1, b: 1, d: 1 } }
			]
		];
		const s = standings(['A', 'B', 'C', 'D'], rounds);
		expect(s.map((x) => x.id)).toEqual(['A', 'C', 'B', 'D']);
		const A = s[0];
		expect(A.mp).toBe(6);
		// opps B (1 pt / 6 → 0.1667 → floored .333) and C (3/6 = .5)
		expect(A.omw).toBeCloseTo((1 / 3 + 0.5) / 2);
		expect(A.gw).toBeCloseTo(12 / 15); // 4 games won of 5 → 12 of 15 game points
	});

	it('counts byes as 2-0 wins but not as opponents', () => {
		const s = standings(['A', 'B', 'C'], [[{ a: 'A', b: 'B', r: { a: 2, b: 0, d: 0 } }, { a: 'C', b: null, r: { a: 2, b: 0, d: 0 } }]]);
		const C = s.find((x) => x.id === 'C')!;
		expect(C.mp).toBe(3);
		expect(C.omw).toBe(0);
		expect(C.byes).toBe(1);
	});
});

describe('pods', () => {
	it('balances pod sizes', () => {
		expect(makePods(ids(10)).map((p) => p.length)).toEqual([5, 5]);
		expect(makePods(ids(17)).map((p) => p.length)).toEqual([6, 6, 5]);
		expect(makePods(ids(8)).map((p) => p.length)).toEqual([8]);
	});
});
