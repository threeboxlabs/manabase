<script lang="ts">
	import { players } from '../players.svelte';
	import Icon from './Icon.svelte';

	/**
	 * `selected` may contain nulls (empty seats); a player's badge is their
	 * index + 1, so it doubles as a seat number.
	 */
	let {
		selected,
		ontoggle,
		onclear
	}: { selected: (string | null)[]; ontoggle: (id: string) => void; onclear?: () => void } = $props();

	let name = $state('');
	let input = $state<HTMLInputElement>();
	let editing = $state(false);

	function add(e: SubmitEvent) {
		e.preventDefault();
		const p = players.add(name);
		if (p && !selected.includes(p.id)) ontoggle(p.id);
		name = '';
		input?.focus(); // keep the keyboard up for the next name
	}

	function rename(id: string, current: string) {
		const next = prompt('Rename player', current);
		if (next) players.rename(id, next);
	}
	function remove(id: string, n: string) {
		if (!confirm(`Delete ${n}?`)) return;
		if (selected.includes(id)) ontoggle(id);
		players.remove(id);
	}
</script>

<div class="stack">
	<form class="row" onsubmit={add}>
		<input
			class="field grow"
			placeholder="Add player"
			bind:this={input}
			bind:value={name}
			enterkeyhint="enter"
			autocomplete="off"
			autocapitalize="words"
		/>
		<!-- preventDefault on pointerdown keeps focus (and the keyboard) in the input -->
		<button class="btn icon" disabled={!name.trim()} aria-label="Add player" onpointerdown={(e) => e.preventDefault()}>
			<Icon name="plus" />
		</button>
	</form>
	{#if players.list.length}
		<div class="chips" class:editing>
			{#each players.list as p (p.id)}
				{@const n = selected.indexOf(p.id)}
				{#if editing}
					<span class="chip">
						<button type="button" class="nm" onclick={() => rename(p.id, p.name)}>{p.name}</button>
						<button type="button" class="del" aria-label="Delete {p.name}" onclick={() => remove(p.id, p.name)}>
							<Icon name="x" size={14} />
						</button>
					</span>
				{:else}
					<button type="button" class="chip" aria-pressed={n >= 0} onclick={() => ontoggle(p.id)}>
						{#if n >= 0}<b>{n + 1}</b>{/if}{p.name}
					</button>
				{/if}
			{/each}
		</div>
		<div class="row end">
			{#if !editing && onclear && selected.some(Boolean)}
				<button type="button" class="btn sm ghost" onclick={onclear}>Clear</button>
			{/if}
			<button type="button" class="btn sm ghost" onclick={() => (editing = !editing)}>{editing ? 'Done' : 'Edit'}</button>
		</div>
	{/if}
</div>

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		max-height: 40dvh;
		overflow: auto;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 12px;
		border: 1px solid var(--key-edge);
		border-bottom-width: 3px;
		border-radius: var(--r);
		background: var(--bg2);
		font-weight: 550;
		animation: in 0.15s ease-out;
	}
	.chip[aria-pressed='true'] {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 15%, var(--bg2));
	}
	.editing .chip {
		padding: 0 4px 0 12px;
		border-style: dashed;
	}
	.chip button {
		border: 0;
		background: none;
		padding: 0;
		min-height: 36px;
	}
	.del {
		display: grid;
		place-items: center;
		width: 28px;
		color: var(--bad);
	}
	b {
		display: grid;
		place-items: center;
		min-width: 20px;
		height: 20px;
		border-radius: 4px;
		background: var(--accent);
		color: var(--accent-fg);
		font-size: 0.75rem;
	}
	.end {
		justify-content: flex-end;
		gap: 0;
		margin-top: -4px;
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: scale(0.9);
		}
	}
</style>
