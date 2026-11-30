<script lang="ts">
	import { TextFieldOutlined } from 'm3-svelte';
	import { devices } from '#lib/mock.ts';

	// Settings for the device being viewed. A sample one, and edits aren't saved.
	const device = devices[0];
	let name = $state(device.name);
</script>

<div class="page">
	<h1 class="page-title">Device settings</h1>

	<div class="field">
		<TextFieldOutlined label="Device name" bind:value={name} />
	</div>

	<dl class="details">
		<div>
			<dt>Model</dt>
			<dd>{device.model}</dd>
		</div>
	</dl>
</div>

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
