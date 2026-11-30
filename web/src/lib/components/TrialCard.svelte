<script lang="ts">
	import CardDetails from '#lib/components/CardDetails.svelte';
	import CardStats, { type Stat } from '#lib/components/CardStats.svelte';
	import LiveConditions from '#lib/components/LiveConditions.svelte';
	import MediaCard from '#lib/components/MediaCard.svelte';
	import TrialStatus from '#lib/components/TrialStatus.svelte';
	import { getKiosk } from '#lib/kiosk.ts';
	import { MOCK_NOW, devices, type Trial } from '#lib/mock.ts';
	import { latestReading } from '#lib/mock-readings.ts';
	import { dateStart, dayNumber, dayStat, isCurrent, timeStat } from '#lib/trials.ts';

	let {
		trial,
		showExperiment = false,
		showReadings = false
	}: {
		trial: Trial;
		showExperiment?: boolean;
		// Show a running trial's readings in place of its start and update times
		showReadings?: boolean;
	} = $props();

	const kiosk = getKiosk();
	const current = $derived(isCurrent(trial));
	const live = $derived(current && showReadings);

	const details = $derived([
		...(showExperiment ? [{ label: 'Experiment', value: trial.experimentName }] : []),
		...(kiosk.current ? [] : [{ label: 'Device', value: trial.deviceName }]),
		{ label: 'Recipe', value: trial.recipeName }
	]);

	// Days, start and last update
	const timing = $derived.by((): Stat[] => {
		const updated = latestReading(trial)?.time;
		const offline = devices.find((d) => d.id === trial.deviceId)!.status === 'offline';
		const future = Date.parse(trial.startedAt) > MOCK_NOW.getTime();
		return [
			current
				? dayStat(trial, MOCK_NOW.getTime())
				: { label: 'Days', value: String(dayNumber(trial, dateStart(trial.endDate!))) },
			timeStat(future ? 'Starts' : 'Started', Date.parse(trial.startedAt)),
			{ ...timeStat('Updated', updated), stale: current && offline }
		];
	});
</script>

<MediaCard
	href="/experiments/{trial.experimentId}/trials/{trial.id}"
	image={trial.thumbnail}
	placeholder="No photo yet"
>
	<span class="name">{trial.name}</span>
	{#if current}
		<TrialStatus {trial} showAge={live} />
	{/if}
	<CardDetails items={details} />
	{#if live}
		<LiveConditions {trial} />
	{:else}
		<CardStats stats={timing} />
	{/if}
</MediaCard>
