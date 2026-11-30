<script lang="ts">
	import type { Snippet } from 'svelte';
	import TrialStatus from '#lib/components/TrialStatus.svelte';
	import { conditionStats } from '#lib/conditions.ts';
	import type { Trial } from '#lib/mock.ts';
	import { dateStart, dayNumber, isCurrent } from '#lib/trials.ts';

	// A trial's camera with its readings in large type beside it. The page puts facts or
	// buttons under the camera.
	let { trial, children }: { trial: Trial; children: Snippet } = $props();

	const current = $derived(isCurrent(trial));
	// A completed trial has no current measurements
	const stats = $derived(
		current
			? conditionStats(trial)
			: [
					{
						label: 'Days',
						value: String(dayNumber(trial, dateStart(trial.endDate!))),
						stale: false
					}
				]
	);
</script>

<!-- Past four readings they take two columns, which fits eight: day and seven measurements -->
<div class={['view', { many: stats.length > 4 }]}>
	<div class="left">
		<div class="photo">
			{#if trial.thumbnail}
				<img src={trial.thumbnail} alt="Camera view of {trial.name}" />
			{:else}
				<span>No photo yet</span>
			{/if}
		</div>
		{@render children()}
	</div>
	<div class="readings">
		{#if current}
			<div class="status">
				<TrialStatus {trial} showAge />
			</div>
		{/if}
		<dl>
			{#each stats as stat (stat.label)}
				<div class:stale={'stale' in stat && stat.stale}>
					<dt>{stat.label}</dt>
					<dd>{stat.value}</dd>
				</div>
			{/each}
		</dl>
	</div>
</div>

<style>
	.view {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1fr) 15rem;
		grid-template-rows: minmax(0, 1fr);
		gap: 1rem;
		min-height: 0;
	}

	.many {
		grid-template-columns: minmax(0, 1fr) 18rem;
	}

	.many dl {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: 0.75rem;
	}

	/* The line between rows, which the second column's first reading doesn't need */
	.many dl > div:nth-child(2) {
		border-top: 0;
	}

	.many dd {
		@apply --m3-title-large;
	}

	.left {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-height: 0;
	}

	.photo {
		position: relative;
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		min-height: 0;
		overflow: clip;
		border-radius: var(--m3-shape-large);
		background: var(--m3c-surface-container);
		color: var(--m3c-on-surface-variant);
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.readings {
		display: flex;
		flex-direction: column;
		min-height: 0;
	}

	.status :global(.line) {
		@apply --m3-body-medium;
		display: block;
	}

	.status :global(.attention) {
		color: var(--m3c-error);
	}

	dl {
		display: grid;
		flex: 1;
		grid-auto-rows: minmax(0, 1fr);
		max-height: 24rem;
		min-height: 0;
		margin: 0;
	}

	dl > div {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 0;
	}

	dl > div + div {
		border-top: 1px solid var(--m3c-outline-variant);
	}

	dt {
		@apply --m3-label-large;
		color: var(--m3c-on-surface-variant);
	}

	dd {
		@apply --m3-headline-medium;
		margin: 0;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.stale dd {
		color: var(--m3c-on-surface-variant);
	}
</style>
