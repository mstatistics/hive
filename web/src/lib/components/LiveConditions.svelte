<script lang="ts">
	import CardStats from '#lib/components/CardStats.svelte';
	import { conditionStats } from '#lib/conditions.ts';
	import type { Trial } from '#lib/mock.ts';
	import { latestReading } from '#lib/mock-readings.ts';

	// A running trial's day and latest readings. Home and device cards both use this. It
	// goes inside a MediaCard.
	let { trial }: { trial: Trial } = $props();
</script>

<CardStats stats={conditionStats(trial)} layout="grid" />
{#if !latestReading(trial)}
	<span class="line">No readings yet</span>
{/if}
