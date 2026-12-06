/**
 * Board layouts. `areas` uses letters a..f for seats in order; `rot` is the
 * rotation (deg, clockwise) each seat's panel needs to face its player.
 *
 * rows:  players along the top and bottom edges (landscape tablet, 2p phone)
 * sides: players along the left and right edges (portrait tablet/phone)
 * `hub` is the vertical position (%) of the menu button, placed on a panel seam.
 */
export type BoardLayout = { areas: string[]; cols: string; rows: string; rot: number[]; hub?: number };

const ROWS: Record<number, BoardLayout> = {
	1: { areas: ['a'], cols: '1fr', rows: '1fr', rot: [0] },
	2: { areas: ['a', 'b'], cols: '1fr', rows: '1fr 1fr', rot: [180, 0] },
	3: { areas: ['a a', 'b c'], cols: '1fr 1fr', rows: '1fr 1fr', rot: [180, 0, 0] },
	4: { areas: ['a b', 'c d'], cols: '1fr 1fr', rows: '1fr 1fr', rot: [180, 180, 0, 0] },
	5: { areas: ['a a b b c c', 'd d d e e e'], cols: 'repeat(6, 1fr)', rows: '1fr 1fr', rot: [180, 180, 180, 0, 0] },
	6: { areas: ['a b c', 'd e f'], cols: '1fr 1fr 1fr', rows: '1fr 1fr', rot: [180, 180, 180, 0, 0, 0] }
};

const SIDES: Record<number, BoardLayout> = {
	1: ROWS[1],
	2: { areas: ['a b'], cols: '1fr 1fr', rows: '1fr', rot: [90, 270] },
	3: { areas: ['a b', 'c c'], cols: '1fr 1fr', rows: '3fr 2fr', rot: [90, 270, 0], hub: 60 },
	4: { areas: ['a b', 'c d'], cols: '1fr 1fr', rows: '1fr 1fr', rot: [90, 270, 90, 270] },
	5: { areas: ['a b', 'c d', 'e e'], cols: '1fr 1fr', rows: '1fr 1fr 0.8fr', rot: [90, 270, 90, 270, 0], hub: 35.7 },
	6: { areas: ['a b', 'c d', 'e f'], cols: '1fr 1fr', rows: '1fr 1fr 1fr', rot: [90, 270, 90, 270, 90, 270] }
};

export function boardLayout(count: number, mode: 'auto' | 'rows' | 'sides', landscape: boolean): BoardLayout {
	const useRows = mode === 'rows' || (mode === 'auto' && (landscape || count <= 2));
	return (useRows ? ROWS : SIDES)[count];
}

export const AREA = 'abcdef';

/**
 * Seat indices in clockwise order around the table, from each seat's position
 * in the layout grid. Used to move every player one seat over.
 */
export function tableOrder(L: BoardLayout): number[] {
	const grid = L.areas.map((r) => r.split(' '));
	const h = grid.length;
	const w = grid[0].length;
	const seats = [...new Set(grid.flat())].map((a) => {
		const cells = grid.flatMap((r, y) => r.flatMap((c, x) => (c === a ? [[x, y]] : [])));
		const cx = cells.reduce((s, [x]) => s + x + 0.5, 0) / cells.length / w - 0.5;
		const cy = cells.reduce((s, [, y]) => s + y + 0.5, 0) / cells.length / h - 0.5;
		return { i: AREA.indexOf(a), angle: Math.atan2(cy, cx) };
	});
	return seats.sort((a, b) => a.angle - b.angle).map((s) => s.i);
}

/** `from[k]` = the seat whose player moves into seat k when everyone moves one seat clockwise. */
export function rotateClockwise(L: BoardLayout): number[] {
	const order = tableOrder(L);
	const from = order.map((_, k) => k);
	order.forEach((seat, k) => (from[order[(k + 1) % order.length]] = seat));
	return from;
}
