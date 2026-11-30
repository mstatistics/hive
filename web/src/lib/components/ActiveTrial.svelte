<script lang="ts">
	import CardDetails from '#lib/components/CardDetails.svelte';
	import LiveConditions from '#lib/components/LiveConditions.svelte';
	import MediaCard from '#lib/components/MediaCard.svelte';
	import TrialStatus from '#lib/components/TrialStatus.svelte';
	import type { Trial } from '#lib/mock.ts';

	// A running trial across the full width: its camera beside its names and readings
	let { trial }: { trial: Trial } = $props();
</script>

<MediaCard
	href="/experiments/{trial.experimentId}/trials/{trial.id}"
	image={trial.thumbnail}
	placeholder="No photo yet"
	wide
>
	<span class="name">{trial.name}</span>
	<TrialStatus {trial} showAge />
	<CardDetails
		items={[
			{ label: 'Experiment', value: trial.experimentName },
			{ label: 'Recipe', value: trial.recipeName }
		]}
	/>
	<LiveConditions {trial} />
</MediaCard>
