import { randInt } from './rng';

export type DieRoll = { sides: number; value: number };

/** App-wide dice overlay. Shown above everything; any tap dismisses it. */
export const roller = $state({ dice: null as DieRoll[] | null });

export function roll(sides: number, count = 1) {
	roller.dice = Array.from({ length: count }, () => ({ sides, value: randInt(sides) + 1 }));
	navigator.vibrate?.(15);
}

/** Coin is a 2-sided die: value 1 = heads, 0 = tails. */
export function flipCoin() {
	roller.dice = [{ sides: 2, value: randInt(2) }];
	navigator.vibrate?.(15);
}

export function dismissRoll() {
	roller.dice = null;
}
