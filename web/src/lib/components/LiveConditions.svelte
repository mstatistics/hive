<script lang="ts">
	import { MOCK_NOW, devices, type Trial } from '#lib/mock.ts';
	import { latestReading } from '#lib/mock-readings.ts';
	import { formatValue, metrics } from '#lib/metrics.ts';
	import { dayNumber, formatAgo, formatShortDate } from '#lib/trials.ts';

	// How a running trial is doing right now. Trial and device cards both use this, so they
	// always agree. It goes inside a MediaCard.
	let { trial }: { trial: Trial } = $props();

	const device = $derived(devices.find((d) => d.id === trial.deviceId)!);
	const reading = $derived(latestReading(trial));
	const offline = $derived(device.status === 'offline');
	const day = $derived(dayNumber(trial, MOCK_NOW.getTime()));
</script>

<span class="line">
	{day < 0 ? `Starts ${formatShortDate(trial.startDate)}` : `Day ${day}`}
	{#if trial.status === 'paused'}
		· <span class="attention">Paused</span>
	{/if}
</span>
{#if offline}
	<span class="line attention">
		Offline · {reading ? 'last reading' : 'last seen'}
		{formatAgo(reading?.time ?? Date.parse(device.lastSeen), MOCK_NOW.getTime())}
	</span>
{/if}
{#if reading}
	<span class="readings" class:stale={offline}>
		{#each metrics as metric (metric.key)}
			{@const value = reading[metric.key]}
			<span class="reading">
				<span class="reading-label">{metric.label}</span>
				<span class="reading-value">{value === null ? '–' : formatValue(metric, value)}</span>
			</span>
		{/each}
	</span>
{:else}
	<span class="line">No readings yet</span>
{/if}

<style>
	.readings {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		margin-top: 0.5rem;
	}

	.reading {
		display: flex;
		flex-direction: column;
	}

	.reading-label {
		@apply --m3-label-small;
		color: var(--m3c-on-surface-variant);
	}

	.reading-value {
		@apply --m3-title-medium;
		font-variant-numeric: tabular-nums;
	}

	/* Old values from an offline device shouldn't look current */
	.stale .reading-value {
		color: var(--m3c-on-surface-variant);
		font-weight: 400;
	}
</style>
