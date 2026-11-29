<script lang="ts">
	import { ListItem, Icon } from 'm3-svelte';
	import iconScience from '@ktibow/iconset-material-symbols/science';
	import iconDevicesOther from '@ktibow/iconset-material-symbols/devices-other';
	import iconArrowForward from '@ktibow/iconset-material-symbols/arrow-forward';
	import TrialCard from '#lib/components/TrialCard.svelte';
	import { trials, experiments, devices } from '#lib/mock.ts';
</script>

<div class="page">
	<h1 class="page-title">Home</h1>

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

	<!-- Experiments preview -->
	<section class="section">
		<a class="section-heading-link" href="/experiments">
			<h2 class="section-heading">Experiments</h2>
			<Icon style="margin-left: 0.25rem;" icon={iconArrowForward}/>
		</a>
		<div class="list-container">
			{#each experiments.slice(0, 3) as exp (exp.id)}
				<ListItem
					headline={exp.name}
					supporting="{trials.filter((t) => t.experimentId === exp.id)
						.length} trials, updated {exp.lastUpdated}"
					href="/experiments/{exp.id}"
				>
					{#snippet leading()}
						<Icon icon={iconScience} />
					{/snippet}
				</ListItem>
			{/each}
		</div>
	</section>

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
</div>

<style>
	.page {
		width: 100%;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0 0 2rem;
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
