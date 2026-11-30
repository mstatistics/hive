<script lang="ts">
	import { ListItem, Icon } from 'm3-svelte';
	import iconDevicesOther from '@ktibow/iconset-material-symbols/devices-other';
	import iconArrowForward from '@ktibow/iconset-material-symbols/arrow-forward';
	import ActiveTrial from '#lib/components/ActiveTrial.svelte';
	import ExperimentList from '#lib/components/ExperimentList.svelte';
	import TrialCard from '#lib/components/TrialCard.svelte';
	import { getKiosk } from '#lib/kiosk.ts';
	import { devices, thisDevice, trials } from '#lib/mock.ts';
	import { isCurrent } from '#lib/trials.ts';

	const kiosk = getKiosk();

	// For kiosk mode, which is only about this device. It runs at most one unfinished trial.
	const activeTrial = trials.find((t) => t.deviceId === thisDevice.id && isCurrent(t));
</script>

<div class="page">
	<!-- Not shown, but screen readers still get a page heading -->
	<h1 class="visually-hidden">Home</h1>

	{#if kiosk.current}
		<section class="section" aria-label="Active trial">
			{#if activeTrial}
				<ActiveTrial trial={activeTrial} />
			{:else}
				<p class="empty">No active trial</p>
			{/if}
		</section>
	{:else}
		<!-- Trials -->
		<section class="section">
			<h2 class="section-heading">Recent Trials</h2>
			<div class="trials-scroll">
				{#each trials.slice(0, 8) as trial (trial.id)}
					<div class="trial-slot">
						<TrialCard {trial} showExperiment showReadings />
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<section class="section">
		<a class="section-heading-link" href="/experiments">
			<h2 class="section-heading">Experiments</h2>
			<Icon style="margin-left: 0.25rem;" icon={iconArrowForward} />
		</a>
		<ExperimentList />
	</section>

	{#if !kiosk.current}
		<!-- Devices preview -->
		<section class="section">
			<a class="section-heading-link" href="/devices">
				<h2 class="section-heading">Devices</h2>
				<Icon style="margin-left: 0.25rem;" icon={iconArrowForward}/>
			</a>
			<div class="list-container">
				{#each devices.slice(0, 3) as device (device.id)}
					<ListItem headline={device.name} supporting={device.model} href="/devices/{device.id}">
						{#snippet leading()}
							<Icon icon={iconDevicesOther} />
						{/snippet}
						{#snippet trailing()}
							<span class="status-dot" data-online={device.status === 'online'}>
								{device.status === 'online' ? 'Online' : 'Offline'}
							</span>
						{/snippet}
					</ListItem>
				{/each}
			</div>
		</section>
	{/if}
</div>

<style>
	.page {
		width: 100%;
		/* Lets the content respond to the space left beside the rail */
		container-type: inline-size;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.section {
		margin-bottom: 2.5rem;
	}

	.section-heading-link {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		margin-bottom: 0.75rem;
		text-decoration: none;
		color: var(--m3c-on-surface);
	}

	.section-heading-link:hover {
		color: var(--m3c-primary);
	}

	.section-heading {
		@apply --m3-title-large;
		margin: 0 0 0.75rem;
	}

	.section-heading-link .section-heading {
		margin-bottom: 0;
	}

	.empty {
		@apply --m3-body-large;
		margin: 0;
		color: var(--m3c-on-surface-variant);
	}

	/* Trials carousel */
	.trials-scroll {
		display: flex;
		gap: 0.75rem;
		overflow-x: auto;
		/* Room for the cards' focus outline, which scrolling would clip */
		margin: -0.3125rem;
		padding: 0.3125rem;
		scroll-padding-inline: 0.3125rem;
		scrollbar-width: none;
	}

	.trials-scroll::-webkit-scrollbar {
		display: none;
	}

	.trial-slot {
		flex-shrink: 0;
		width: 276px;
	}

	.status-dot {
		@apply --m3-label-small;
		padding: 0.15rem 0.6rem;
		border-radius: 999px;
		font-weight: 600;
		white-space: nowrap;
	}

	.status-dot[data-online='true'] {
		background: var(--m3c-primary-container);
		color: var(--m3c-on-primary-container);
	}

	.status-dot[data-online='false'] {
		background: var(--m3c-error-container);
		color: var(--m3c-on-error-container);
	}
</style>
