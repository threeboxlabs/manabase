<script lang="ts">
	import '../app.css';
	import { dev } from '$app/env';
	import RollOverlay from '#lib/ui/RollOverlay.svelte';
	import { applySettings } from '#lib/settings.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	applySettings();

	$effect(() => {
		if (!dev && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
	});
</script>

{@render children()}
<RollOverlay />
