<script lang="ts">
	import { thisDevice } from '#lib/mock.ts';
	import { getClock } from '#lib/time-format.ts';
	import Screen from './Screen.svelte';
	import TouchField from './TouchField.svelte';

	const clock = getClock();

	// Settings for this device. The clock choice is remembered. The name isn't saved.
	let name = $state(thisDevice.name);
</script>

<Screen title="Device settings">
	<TouchField label="Device name" bind:value={name} />
	<button
		type="button"
		class="switch-row"
		role="switch"
		aria-checked={!clock.hour12}
		onclick={() => clock.choose(!clock.hour12)}
	>
		<span>24-hour time</span>
		<span class="track" aria-hidden="true"><span class="thumb"></span></span>
	</button>
	<dl>
		<dt>Model</dt>
		<dd>{thisDevice.model}</dd>
	</dl>
</Screen>

<style>
	/* The whole row is the switch, so there's a large target */
	.switch-row {
		@apply --m3-title-large;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: space-between;
		min-height: 5rem;
		padding: 0 1rem;
		border: 2px solid var(--m3c-outline-variant);
		border-radius: var(--m3-shape-medium);
		background: transparent;
		color: var(--m3c-on-surface);
		font-family: var(--m3-font);
		cursor: pointer;
	}

	.switch-row:focus-visible {
		outline: 3px solid var(--m3c-secondary);
	}

	.track {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		width: 5rem;
		height: 3rem;
		padding: 0.375rem;
		border: 2px solid var(--m3c-outline);
		border-radius: var(--m3-shape-full);
		background: var(--m3c-surface-container-highest);
	}

	.thumb {
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		background: var(--m3c-outline);
		transition: translate var(--m3-easing-fast);
	}

	[aria-checked='true'] .track {
		border-color: var(--m3c-primary);
		background: var(--m3c-primary);
	}

	[aria-checked='true'] .thumb {
		translate: 2rem;
		background: var(--m3c-on-primary);
	}

	dl {
		margin: 0;
		padding-inline: 1rem;
	}

	dt {
		@apply --m3-label-large;
		color: var(--m3c-on-surface-variant);
	}

	dd {
		@apply --m3-title-large;
		margin: 0;
	}
</style>
