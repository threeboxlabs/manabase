<script lang="ts">
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import Settings from './Settings.svelte';

	let { title }: { title?: string } = $props();
	let menu = $state<HTMLDialogElement>();
	let settings = $state<HTMLDialogElement>();

	const here = (path: string) => (page.url.pathname.replace(/\/$/, '') || '/') === path;
</script>

<header class="top">
	<h1 class="wordmark ellipsis">{title ?? 'Manabase'}</h1>
	<button class="burger" aria-label="Menu" aria-haspopup="dialog" onclick={() => menu?.showModal()}>
		<Icon name="menu" size={26} />
	</button>
</header>

<dialog bind:this={menu} aria-label="Menu" onclick={(e) => e.target === menu && menu?.close()}>
	<div class="sheet">
		<div class="head">
			<h2>Manabase</h2>
			<button class="btn ghost" onclick={() => menu?.close()}>Done</button>
		</div>
		<nav class="actions">
			<a href="/" aria-current={here('/') ? 'page' : undefined} onclick={() => menu?.close()}>Life</a>
			<a href="/event" aria-current={here('/event') ? 'page' : undefined} onclick={() => menu?.close()}>Event</a>
			<button onclick={() => (menu?.close(), settings?.showModal())}>Settings</button>
		</nav>
	</div>
</dialog>

<Settings bind:dialog={settings} />

<style>
	.burger {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		margin-right: -10px;
		border: 0;
		background: none;
		color: var(--on-table);
	}
	dialog {
		width: 100%;
	}
	.sheet {
		padding: 24px;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 24px;
	}
	.head h2 {
		font-size: 22px;
		letter-spacing: -0.5px;
	}
	.head .btn {
		margin-right: -14px;
	}
	.actions {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.actions a,
	.actions button {
		display: flex;
		align-items: center;
		min-height: 56px;
		padding: 14px 16px;
		border: 1px solid var(--key-edge);
		border-bottom-width: 3px;
		border-radius: var(--r);
		background: var(--surface);
		color: var(--ink);
		font-size: 16px;
		text-align: left;
		text-decoration: none;
	}
	.actions a:active,
	.actions button:active {
		border-bottom-width: 1px;
	}
	.actions [aria-current='page'] {
		color: var(--accent);
		font-weight: 600;
	}
</style>
