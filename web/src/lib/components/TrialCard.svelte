<script lang="ts">
	import LiveConditions from '#lib/components/LiveConditions.svelte';
	import MediaCard from '#lib/components/MediaCard.svelte';
	import type { Trial } from '#lib/mock.ts';
	import { dateStart, dayNumber, formatDate, formatShortDate, isCurrent } from '#lib/trials.ts';

	let { trial, showExperiment = false }: { trial: Trial; showExperiment?: boolean } = $props();

	function completedLabel(): string {
		const days = dayNumber(trial, dateStart(trial.endDate!));
		return `${formatShortDate(trial.startDate)} – ${formatDate(trial.endDate!)} · ${days} days`;
	}
</script>

<MediaCard
	href="/experiments/{trial.experimentId}/trials/{trial.id}"
	image={trial.thumbnail}
	placeholder="No photo yet"
>
	<span class="name">{trial.name}</span>
	{#if showExperiment}
		<span class="line">{trial.experimentName}</span>
	{/if}
	<span class="line">{trial.deviceName} · {trial.recipeName}</span>
	<!-- Conditions only mean something while the trial is running -->
	{#if isCurrent(trial)}
		<LiveConditions {trial} />
	{:else}
		<span class="line">{completedLabel()}</span>
	{/if}
</MediaCard>
