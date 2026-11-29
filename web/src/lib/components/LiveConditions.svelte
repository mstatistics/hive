<script lang="ts">
	import CardStats, { type Stat } from '#lib/components/CardStats.svelte';
	import { MOCK_NOW, devices, type Trial } from '#lib/mock.ts';
	import { latestReading } from '#lib/mock-readings.ts';
	import { formatValue, metrics } from '#lib/metrics.ts';
	import { dayStat } from '#lib/trials.ts';

	// A running trial's day and latest readings. Trial and device cards both use this, so
	// they always agree. It goes inside a MediaCard.
	let { trial }: { trial: Trial } = $props();

	const device = $derived(devices.find((d) => d.id === trial.deviceId)!);
	const reading = $derived(latestReading(trial));

	const stats = $derived.by((): Stat[] => {
		const day = dayStat(trial, MOCK_NOW.getTime());
		if (!reading) return [day];
		const stale = device.status === 'offline';
		return [
			day,
			...metrics.map((metric) => {
				const value = reading[metric.key];
				return {
					label: metric.label,
					value: value === null ? '–' : formatValue(metric, value),
					stale
				};
			})
		];
	});
</script>

<CardStats {stats} layout="grid" />
{#if !reading}
	<span class="line">No readings yet</span>
{/if}
