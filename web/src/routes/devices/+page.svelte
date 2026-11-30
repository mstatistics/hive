<script lang="ts">
	import CreateButton from '#lib/components/CreateButton.svelte';
	import DeviceCard from '#lib/components/DeviceCard.svelte';
	import FormDialog from '#lib/components/FormDialog.svelte';
	import { getKiosk } from '#lib/kiosk.ts';
	import { devices } from '#lib/mock.ts';
	import TouchNotFound from '#lib/touch/TouchNotFound.svelte';

	// This page doesn't exist in kiosk mode, which is only about this device
	const kiosk = getKiosk();

	// Adding a device: the user types a short-lived claim code into it. This one is only a
	// sample until the cloud can issue real codes. No look-alike characters.
	const codeCharacters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
	let adding = $state(false);
	let code = $state('');

	function addDevice() {
		const group = () =>
			Array.from(
				{ length: 4 },
				() => codeCharacters[Math.floor(Math.random() * codeCharacters.length)]
			).join('');
		code = `${group()}-${group()}`;
		adding = true;
	}
</script>

{#if kiosk.current}
	<TouchNotFound />
{:else}
	<div class="page">
		<header class="page-header">
			<h1 class="page-title">Devices</h1>
			<CreateButton label="Add device" onclick={addDevice} />
		</header>

		{#if devices.length === 0}
			<p class="empty">No devices yet</p>
		{:else}
			<ul class="grid">
				{#each devices as device (device.id)}
					<li>
						<DeviceCard {device} />
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	<FormDialog bind:open={adding} headline="Add device">
		<p class="instructions">Enter this code on the new device. It will appear here once connected.</p>
		<p class="code">{code}</p>
		<p class="note">Sample code: connecting devices isn't built yet.</p>
	</FormDialog>
{/if}

<style>
	.page {
		width: 100%;
		/* Lets the content respond to the space left beside the rail */
		container-type: inline-size;
	}

	.page-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0;
	}

	.empty {
		@apply --m3-body-large;
		color: var(--m3c-on-surface-variant);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.grid li {
		min-width: 0;
	}

	.instructions,
	.code,
	.note {
		margin: 0;
	}

	.instructions {
		@apply --m3-body-medium;
		color: var(--m3c-on-surface-variant);
	}

	.code {
		@apply --m3-headline-medium;
		font-family: var(--m3-font-mono);
		text-align: center;
		user-select: all;
	}

	.note {
		@apply --m3-body-small;
		color: var(--m3c-on-surface-variant);
	}

	@media (width < 600px) {
		/* Keeps the last card clear of the FAB */
		.page {
			padding-bottom: 5rem;
		}
	}
</style>
