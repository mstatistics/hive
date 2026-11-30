<script lang="ts">
	import { getKiosk } from '#lib/kiosk.ts';
	import TouchSettings from '#lib/touch/TouchSettings.svelte';
	import { TextFieldOutlined } from 'm3-svelte';
	import { thisDevice } from '#lib/mock.ts';

	const kiosk = getKiosk();

	// Settings for this device. Edits aren't saved.
	let name = $state(thisDevice.name);
</script>

{#if kiosk.current}
	<TouchSettings />
{:else}
	<div class="page">
		<h1 class="page-title">Device settings</h1>

		<div class="field">
			<TextFieldOutlined label="Device name" bind:value={name} />
		</div>

		<dl class="details">
			<div>
				<dt>Model</dt>
				<dd>{thisDevice.model}</dd>
			</div>
		</dl>
	</div>
{/if}

<style>
	.page {
		width: 100%;
		max-width: 32rem;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0 0 2rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		/* Matches the page so the field label blends in */
		--m3v-background: var(--m3c-surface);
	}

	.details {
		margin: 1.5rem 0 0;
	}

	dt {
		@apply --m3-body-small;
		color: var(--m3c-on-surface-variant);
	}

	dd {
		@apply --m3-body-large;
		margin: 0;
	}
</style>
