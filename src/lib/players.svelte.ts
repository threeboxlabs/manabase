import { persisted } from './storage.svelte';
import { uid } from './rng';

export type Player = { id: string; name: string; used: number };

const store = persisted<Player[]>('mb:players', []);

export const players = {
	/** Most recently used first. */
	get list(): Player[] {
		return store.v.toSorted((a, b) => b.used - a.used || a.name.localeCompare(b.name));
	},
	get(id: string) {
		return store.v.find((p) => p.id === id);
	},
	name(id: string) {
		return this.get(id)?.name ?? '?';
	},
	/** Adds a player, or returns the existing one with the same name. */
	add(name: string): Player | undefined {
		name = name.trim();
		if (!name) return;
		const existing = store.v.find((p) => p.name.toLowerCase() === name.toLowerCase());
		if (existing) return existing;
		const p = { id: uid(), name, used: Date.now() };
		store.v.push(p);
		return p;
	},
	rename(id: string, name: string) {
		const p = this.get(id);
		if (p && name.trim()) p.name = name.trim();
	},
	remove(id: string) {
		store.v = store.v.filter((p) => p.id !== id);
	},
	touch(ids: string[]) {
		const now = Date.now();
		for (const p of store.v) if (ids.includes(p.id)) p.used = now;
	}
};
