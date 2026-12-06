<script lang="ts">
	import { roller, dismissRoll } from '../roll.svelte';
	import Die from './Die.svelte';

	const dice = $derived(roller.dice);
	const total = $derived(dice?.reduce((s, d) => s + d.value, 0) ?? 0);
</script>

{#if dice}
	<!-- Full-screen catcher: the dismissing tap never reaches the app underneath. -->
	<button class="overlay" aria-label="Dismiss roll" onclick={dismissRoll}>
		<div class="dice" style:--n={dice.length}>
			{#each dice as d, i (i)}
				<div class="die"><Die sides={d.sides} value={d.value} /></div>
			{/each}
		</div>
		{#if dice.length > 1}<div class="total">Total {total}</div>{/if}
	</button>
{/if}

<style>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 1000;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		border: 0;
		padding: 24px;
		background: rgb(0 0 0 / 0.78);
		color: #fff;
		animation: in 0.15s ease-out;
	}
	.dice {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 4vmin;
	}
	.die {
		width: min(55vmin, calc(85vw / var(--n)), 320px);
		aspect-ratio: 1;
		animation: pop 0.25s cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	.total {
		font-size: 1.6rem;
		font-weight: 750;
	}
	@keyframes in {
		from {
			opacity: 0;
		}
	}
	@keyframes pop {
		from {
			transform: scale(0.6) rotate(-25deg);
			opacity: 0;
		}
	}
</style>
