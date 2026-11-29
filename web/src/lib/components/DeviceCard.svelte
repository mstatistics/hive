<script lang="ts">
	import CardDetails from '#lib/components/CardDetails.svelte';
	import LiveConditions from '#lib/components/LiveConditions.svelte';
	import MediaCard from '#lib/components/MediaCard.svelte';
	import TrialStatus from '#lib/components/TrialStatus.svelte';
	import { MOCK_NOW, trials, type Device } from '#lib/mock.ts';
	import { formatAgo, isCurrent } from '#lib/trials.ts';

	let { device }: { device: Device } = $props();

	// A device runs at most one unfinished trial, and shows that trial's photo and readings
	const trial = $derived(trials.find((t) => t.deviceId === device.id && isCurrent(t)));
</script>

<MediaCard
	href="/devices/{device.id}"
	image={trial?.thumbnail}
	placeholder={trial ? 'No photo yet' : 'No active trial'}
>
	<span class="name">{device.name}</span>
	{#if trial}
		<TrialStatus {trial} showAge />
		<CardDetails
			items={[
				{ label: 'Trial', value: trial.name },
				{ label: 'Recipe', value: trial.recipeName }
			]}
		/>
		<LiveConditions {trial} />
	{:else if device.status === 'offline'}
		<span class="line attention">
			Offline, last seen {formatAgo(Date.parse(device.lastSeen), MOCK_NOW.getTime())}
		</span>
	{:else}
		<span class="line">Online</span>
	{/if}
</MediaCard>
