import { describe, expect, it } from 'vitest';
import { boardLayout, rotateClockwise, tableOrder } from './layouts';

describe('table order', () => {
	it('goes clockwise around a 2×2 table', () => {
		expect(tableOrder(boardLayout(4, 'rows', true))).toEqual([0, 1, 3, 2]);
	});
	it('handles a wide seat across the top', () => {
		expect(tableOrder(boardLayout(3, 'rows', true))).toEqual([0, 2, 1]);
	});
	it('moves every player one seat clockwise', () => {
		// a b / c d: a→b, b→d, d→c, c→a
		expect(rotateClockwise(boardLayout(4, 'rows', true))).toEqual([2, 0, 3, 1]);
		expect(rotateClockwise(boardLayout(2, 'auto', false))).toEqual([1, 0]);
	});
	it('covers every seat once for every layout', () => {
		for (const mode of ['rows', 'sides'] as const)
			for (let n = 1; n <= 6; n++) {
				const from = rotateClockwise(boardLayout(n, mode, false));
				expect([...from].sort()).toEqual([...Array(n).keys()]);
			}
	});
});
