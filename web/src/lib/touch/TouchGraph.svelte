<script lang="ts">
	import { Icon } from 'm3-svelte';
	import iconBack from '@ktibow/iconset-material-symbols/arrow-back';
	import iconFit from '@ktibow/iconset-material-symbols/fit-screen';
	import iconDownload from '@ktibow/iconset-material-symbols/download';
	import iconTune from '@ktibow/iconset-material-symbols/tune';
	import iconZoomIn from '@ktibow/iconset-material-symbols/zoom-in';
	import iconZoomOut from '@ktibow/iconset-material-symbols/zoom-out';
	import TimeSeriesChart from '#lib/components/TimeSeriesChart.svelte';
	import {
		Compare,
		MAX_TRIALS,
		alignments,
		fileName,
		ranges,
		saveToDrive
	} from '#lib/compare.svelte.ts';
	import { metrics } from '#lib/metrics.ts';
	import type { Trial } from '#lib/mock.ts';
	import { getClock } from '#lib/time-format.ts';
	import { dateStart, isCurrent } from '#lib/trials.ts';
	import FullScreen from './FullScreen.svelte';
	import PagedList from './PagedList.svelte';
	import PickerField from './PickerField.svelte';
	import TouchButton from './TouchButton.svelte';

	// The graph on a screen of its own. One graph fits, so it holds up to two measurements.
	let {
		trials,
		title,
		back,
		single = false
	}: { trials: Trial[]; title: string; back: string; single?: boolean } = $props();

	const MAX_MEASUREMENTS = 2;
	const view = new Compare(() => trials);
	const clock = getClock();
	// With one trial, color says which measurement. When comparing trials it has to say
	// which trial, and solid or dashed says the measurement.
	const measureColors = $derived(view.selected.length === 1);
	const shown = $derived.by(() => {
		const chart = view.charts[0];
		if (!chart || !measureColors) return chart;
		return {
			...chart,
			series: chart.series.map((line) => ({ ...line, color: chart.measures[line.axis].color }))
		};
	});
	// A single trial's changes, such as a new recipe. Ones made at once share a line.
	const markers = $derived.by(() => {
		const trial = view.selected[0];
		if (!measureColors || !trial?.history) return [];
		const labels: Record<string, string[]> = {};
		for (const event of trial.history) (labels[event.at] ??= []).push(event.label);
		return Object.entries(labels).map(([at, names]) => {
			const time = Date.parse(at);
			return {
				x: view.xMode === 'day' ? (time - dateStart(trial.startDate)) / 86_400_000 : time,
				label: names.length > 1 ? `${names.length} changes` : names[0]
			};
		});
	});
	// Full names only fit while there are few measurements
	const compact = metrics.length > 4;

	let options = $state(false);
	let picking = $state(false);

	let chart = $state<ReturnType<typeof TimeSeriesChart>>();
	let container = $state<HTMLDivElement>();
	let imageFailed = $state(false);

	async function saveGraph() {
		const image = await view.image(
			title,
			() => (width, height, ratio) => chart?.toCanvas(width, height, ratio),
			container!,
			measureColors
		);
		options = false;
		imageFailed = !image;
		if (image) saveToDrive(image, fileName(title, 'png'));
	}

	function saveCsv() {
		options = false;
		// There's only this device, so the file doesn't name it
		saveToDrive(view.csv(false), fileName(title, 'csv'));
	}
</script>

<div class="graph-screen" bind:this={container}>
	<header>
		<TouchButton variant="text" icon={iconBack} label="Back to {title}" href={back} />
		<div
			class={['measurements', { colored: measureColors }]}
			role="group"
			aria-label="Measurements, up to two"
		>
			{#each metrics as metric (metric.key)}
				<span style:--measure="var({metric.color})">
					<TouchButton
						variant="outlined"
						selected={view.shownMetrics.includes(metric.key)}
						aria-label={metric.label}
						onclick={() => view.toggleMetric(metric.key, MAX_MEASUREMENTS)}
					>
						{compact ? metric.short : metric.label}
					</TouchButton>
				</span>
			{/each}
		</div>
		<TouchButton icon={iconTune} label="Graph options" onclick={() => (options = true)} />
	</header>

	<!-- Names the trials, and their line colors when comparing -->
	<h1 class="legend">
		{#if imageFailed}
			<span class="failed" role="alert">The image couldn't be created</span>
		{:else}
			{#each view.selected as trial (trial.id)}
				<span class="entry">
					{#if !measureColors}
						<span class="key" style:background="var(--series-{view.selection[trial.id]})"></span>
					{/if}
					<span class="trial-name">{trial.name}</span>
				</span>
			{/each}
		{/if}
	</h1>

	<div class="main">
		<div class="plot">
			{#if view.selected.length === 0}
				<p>Select a trial in the graph options</p>
			{:else if view.visibleMetrics.length === 0}
				<p>Select a measurement</p>
			{:else if !view.hasData}
				<p>No readings in this range</p>
			{:else if shown}
				<TimeSeriesChart
					bind:this={chart}
					measures={shown.measures}
					series={shown.series}
					xMode={view.xMode}
					group="touch-graph"
					fill
					{measureColors}
					hour12={clock.hour12}
					{markers}
				/>
			{/if}
		</div>
		<div class="zoom">
			<TouchButton
				icon={iconZoomIn}
				label="Zoom in"
				disabled={!view.hasGraph}
				onclick={() => chart?.zoomBy(0.5)}
			/>
			<TouchButton
				icon={iconZoomOut}
				label="Zoom out"
				disabled={!view.hasGraph}
				onclick={() => chart?.zoomBy(2)}
			/>
			<TouchButton
				icon={iconFit}
				label="Reset zoom"
				disabled={!view.hasGraph}
				onclick={() => view.zoomReset++}
			/>
		</div>
	</div>
</div>

<FullScreen bind:open={options} title="Graph options" cancelLabel="Done">
	<div class="option" role="group" aria-label="Align by">
		<span class="option-label">Align by</span>
		<div class="choices">
			{#each alignments as option (option.value)}
				<TouchButton
					variant="outlined"
					selected={view.xMode === option.value}
					onclick={() => (view.xMode = option.value)}
				>
					{option.label}
				</TouchButton>
			{/each}
		</div>
	</div>
	<div class="option" role="group" aria-label="Range">
		<span class="option-label">Show {view.xMode === 'day' ? 'first' : 'last'}</span>
		<div class="choices">
			{#each ranges[view.xMode] as option (option.value)}
				<TouchButton
					variant="outlined"
					selected={view.range === option.value}
					onclick={() => view.setRange(option.value)}
				>
					{option.short}
				</TouchButton>
			{/each}
		</div>
	</div>
	{#if !single}
		<PickerField
			label="Trials"
			value="{view.selected.length} of {trials.length} shown"
			onclick={() => (picking = true)}
		/>
	{/if}
	<div class="save-choices">
		<TouchButton icon={iconDownload} disabled={!view.hasGraph} onclick={saveGraph}>
			Download graph
		</TouchButton>
		<TouchButton icon={iconDownload} disabled={!view.hasGraph} onclick={saveCsv}>
			Download CSV
		</TouchButton>
	</div>
</FullScreen>

<FullScreen bind:open={picking} title="Trials, up to {MAX_TRIALS}" cancelLabel="Done">
	<PagedList
		items={trials}
		rows={5}
		selected={(trial) => trial.id in view.selection}
		disabled={(trial) => view.full && !(trial.id in view.selection)}
		onselect={(trial) => view.toggleTrial(trial.id)}
	>
		{#snippet item(trial)}
			<span
				class="swatch"
				style:background={trial.id in view.selection
					? `var(--series-${view.selection[trial.id]})`
					: undefined}
			></span>
			<span class="lines">
				<span class="main">{trial.name}</span>
				<span class="sub">{isCurrent(trial) ? 'Current' : 'Completed'}</span>
			</span>
		{/snippet}
	</PagedList>
</FullScreen>

<style>
	.graph-screen {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		height: 100%;
		padding: 0.5rem;
		overflow: hidden;
	}

	header {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.5rem;
	}

	.measurements {
		display: flex;
		flex: 1;
		justify-content: center;
		gap: 0.5rem;
		min-width: 0;
	}

	.measurements > span {
		display: grid;
		flex: 1 1 0;
		min-width: 4rem;
	}

	.measurements :global(button) {
		min-width: 0;
		padding-inline: 0.25rem;
	}

	/* A selected measurement wears its line's color */
	.colored :global(button.on) {
		--fill: var(--m3c-secondary-container);
		--ink: var(--m3c-on-secondary-container);
		border-color: var(--measure);
		box-shadow: inset 0 -0.5rem 0 var(--measure);
	}

	.legend {
		@apply --m3-label-large;
		display: flex;
		flex-shrink: 0;
		justify-content: center;
		gap: 1rem;
		height: 1.5rem;
		margin: 0;
		overflow: hidden;
	}

	/* Long names share the line evenly, and short ones take only what they need */
	.entry {
		display: flex;
		flex: 1 1 0;
		align-items: center;
		gap: 0.375rem;
		max-width: max-content;
		min-width: 0;
	}

	.trial-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.key {
		flex-shrink: 0;
		width: 1rem;
		height: 0.25rem;
	}

	.failed {
		color: var(--m3c-error);
	}

	.main {
		display: flex;
		flex: 1;
		gap: 0.5rem;
		min-height: 0;
	}

	.plot {
		flex: 1;
		min-width: 0;
		min-height: 0;
	}

	.plot p {
		@apply --m3-title-large;
		margin: 2rem;
		color: var(--m3c-on-surface-variant);
		text-align: center;
	}

	.zoom {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.75rem;
	}

	.option {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.option-label {
		@apply --m3-title-medium;
		color: var(--m3c-on-surface-variant);
	}

	.choices {
		display: grid;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		gap: 0.75rem;
	}

	.swatch {
		box-sizing: border-box;
		flex-shrink: 0;
		width: 1.5rem;
		height: 1.5rem;
		border: 2px solid var(--m3c-outline);
		border-radius: var(--m3-shape-extra-small);
	}

	/* At the bottom, apart from the settings above */
	.save-choices {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-auto-rows: 4.5rem;
		gap: 0.75rem;
		margin-top: auto;
	}
</style>
