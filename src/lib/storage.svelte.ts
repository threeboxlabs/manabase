/**
 * Reactive state backed by localStorage. Reads synchronously on creation so
 * there's no flash on load; writes whenever anything inside changes.
 */
export function persisted<T>(key: string, initial: T): { v: T } {
	let value = $state<T>(read(key, initial));

	$effect.root(() => {
		$effect(() => {
			const snap = $state.snapshot(value);
			try {
				localStorage.setItem(key, JSON.stringify(snap));
			} catch {
				// quota or private mode — keep running in memory
			}
		});
	});

	return {
		get v() {
			return value;
		},
		set v(next: T) {
			value = next;
		}
	};
}

function read<T>(key: string, fallback: T): T {
	try {
		const raw = localStorage.getItem(key);
		return raw == null ? fallback : (JSON.parse(raw) as T);
	} catch {
		return fallback;
	}
}
