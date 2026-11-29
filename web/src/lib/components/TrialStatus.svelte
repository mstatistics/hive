<script lang="ts">
	import { MOCK_NOW, devices, type Trial } from '#lib/mock.ts';
	import { latestReading } from '#lib/mock-readings.ts';
	import { formatAgo } from '#lib/trials.ts';

	// What needs attention about a running trial, as lines inside a MediaCard
	let { trial, showAge = false }: { trial: Trial; showAge?: boolean } = $props();

	const device = $derived(devices.find((d) => d.id === trial.deviceId)!);
	const reading = $derived(latestReading(trial));
</script>

{#if trial.status === 'paused'}
	<span class="line attention">Paused</span>
{/if}
{#if device.status === 'offline'}
	<span class="line attention">
		{#if showAge}
			Offline, {reading ? 'last reading' : 'last seen'}
			{formatAgo(reading?.time ?? Date.parse(device.lastSeen), MOCK_NOW.getTime())}
		{:else}
			Offline
		{/if}
	</span>
{/if}
