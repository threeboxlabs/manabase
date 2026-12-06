<script lang="ts">
	import { life } from '#lib/life/game.svelte.ts';
	import Board from '#lib/life/Board.svelte';
	import Setup from '#lib/life/Setup.svelte';
</script>

{#if life.game}
	<Board />
{:else}
	<Setup />
{/if}
