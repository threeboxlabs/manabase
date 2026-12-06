import { persisted } from './storage.svelte';

/** GridZero's colour options. Clay is Manabase's default. */
export type Theme = 'ink' | 'moss' | 'clay';
export type Appearance = 'system' | 'light' | 'dark' | 'scheduled';
export type Settings = { theme: Theme; appearance: Appearance; lightAt: string; darkAt: string };

export const THEMES: Theme[] = ['ink', 'moss', 'clay'];
const defaults: Settings = { theme: 'clay', appearance: 'system', lightAt: '07:00', darkAt: '19:00' };

const stored = persisted<Settings>('mb:settings', defaults);
export const settings = stored.v;
for (const k of Object.keys(defaults) as (keyof Settings)[]) (settings[k] as string) ??= defaults[k];

const minutes = (t: string) => {
	const [h, m] = t.split(':').map(Number);
	return h * 60 + m;
};

export function isDark(s: Settings, systemDark: boolean, now = new Date()): boolean {
	if (s.appearance === 'system') return systemDark;
	if (s.appearance !== 'scheduled') return s.appearance === 'dark';
	const t = now.getHours() * 60 + now.getMinutes();
	const light = minutes(s.lightAt);
	const dark = minutes(s.darkAt);
	const isLight = light < dark ? t >= light && t < dark : t >= light || t < dark;
	return !isLight;
}

/** Keeps <html data-scheme/data-theme> and the browser chrome colour in sync. */
export function applySettings() {
	const media = matchMedia('(prefers-color-scheme: dark)');
	const apply = () => {
		const root = document.documentElement;
		root.dataset.theme = settings.theme;
		root.dataset.scheme = isDark(settings, media.matches) ? 'dark' : 'light';
		localStorage.setItem('mb:scheme', root.dataset.scheme);
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute('content', getComputedStyle(root).backgroundColor);
	};
	$effect(() => {
		void settings.theme, settings.appearance, settings.lightAt, settings.darkAt;
		apply();
	});
	$effect(() => {
		media.addEventListener('change', apply);
		const tick = setInterval(apply, 60_000);
		return () => {
			media.removeEventListener('change', apply);
			clearInterval(tick);
		};
	});
}
