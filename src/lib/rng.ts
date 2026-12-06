/** Uniform integer in [0, n) using crypto, rejection-sampled to avoid modulo bias. */
export function randInt(n: number): number {
	if (n <= 1) return 0;
	const buf = new Uint32Array(1);
	const limit = Math.floor(0x1_0000_0000 / n) * n;
	let x: number;
	do {
		crypto.getRandomValues(buf);
		x = buf[0];
	} while (x >= limit);
	return x % n;
}

/** Fisher–Yates; returns a new array. */
export function shuffle<T>(arr: readonly T[]): T[] {
	const a = arr.slice();
	for (let i = a.length - 1; i > 0; i--) {
		const j = randInt(i + 1);
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

export const pick = <T>(arr: readonly T[]): T => arr[randInt(arr.length)];

/** 8 hex chars. Not crypto.randomUUID(): that only exists in secure contexts (HTTPS/localhost), not on a LAN IP. */
export const uid = (): string =>
	Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Split into `k` groups whose sizes differ by at most one, largest first. */
export function chunkEven<T>(arr: readonly T[], k: number): T[][] {
	const out: T[][] = [];
	let i = 0;
	for (let g = 0; g < k; g++) {
		const size = Math.ceil((arr.length - i) / (k - g));
		out.push(arr.slice(i, i + size));
		i += size;
	}
	return out;
}
