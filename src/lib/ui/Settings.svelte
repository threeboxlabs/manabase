<script lang="ts">
	import { settings, THEMES } from '../settings.svelte';

	let { dialog = $bindable() }: { dialog?: HTMLDialogElement } = $props();
	const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
</script>

<dialog bind:this={dialog} aria-labelledby="settings-title" onclick={(e) => e.target === dialog && dialog?.close()}>
	<div class="sheet">
		<div class="head">
			<h2 id="settings-title">Settings</h2>
			<button class="btn ghost" onclick={() => dialog?.close()}>Done</button>
		</div>
		<fieldset>
			<legend>Appearance</legend>
			<div class="themes" role="group" aria-label="Color theme">
				{#each THEMES as t (t)}
					<button aria-pressed={settings.theme === t} onclick={() => (settings.theme = t)}>
						<span class="swatch {t}"></span>{cap(t)}
					</button>
				{/each}
			</div>
			<label>
				Appearance
				<select class="field" bind:value={settings.appearance}>
					<option value="system">System</option>
					<option value="light">Light</option>
					<option value="dark">Dark</option>
					<option value="scheduled">Scheduled</option>
				</select>
			</label>
			{#if settings.appearance === 'scheduled'}
				<label>Light at<input class="field" type="time" bind:value={settings.lightAt} /></label>
				<label>Dark at<input class="field" type="time" bind:value={settings.darkAt} /></label>
			{/if}
		</fieldset>
	</div>
</dialog>

<style>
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
	fieldset {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 12px;
		padding: 0;
		font-size: 13px;
		font-weight: 550;
	}
	.themes {
		display: flex;
		gap: 8px;
	}
	.themes button {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 14px 12px;
		border: 0;
		border-radius: 8px;
		background: var(--surface);
		color: var(--ink);
		font-size: 13px;
	}
	.themes button[aria-pressed='true'] {
		background: color-mix(in srgb, var(--accent) 10%, var(--paper));
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.swatch {
		width: 30px;
		height: 30px;
		border-radius: 50%;
	}
	.swatch.ink {
		background: #315e91;
	}
	.swatch.moss {
		background: #416b50;
	}
	.swatch.clay {
		background: #a45c43;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 10px;
		font-size: 14px;
	}
	.field {
		min-height: 48px;
		border-bottom-width: 1px;
		background: var(--surface);
	}
</style>
