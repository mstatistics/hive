<script lang="ts">
	import { Button, Chip, Icon } from 'm3-svelte';
	import iconCheck from '@ktibow/iconset-material-symbols/check';
	import iconDownload from '@ktibow/iconset-material-symbols/download';
	import iconTune from '@ktibow/iconset-material-symbols/tune';
	import TimeSeriesChart, { type Series } from './TimeSeriesChart.svelte';
	import { chartImage, type DrawChart } from '#lib/chart-image.ts';
	import { getKiosk } from '#lib/kiosk.ts';
	import { MOCK_NOW, type Trial } from '#lib/mock.ts';
	import { readingsFor, type Reading } from '#lib/mock-readings.ts';
	import { metrics, type MetricKey } from '#lib/metrics.ts';
	import { dateStart, isCurrent } from '#lib/trials.ts';

	// The trials of one experiment, in display order
	let { trials, title }: { trials: Trial[]; title: string } = $props();

	const kiosk = getKiosk();

	const MAX_TRIALS = 8;
	const HOUR_MS = 3_600_000;
	const DAY_MS = 24 * HOUR_MS;
	const id = $props.id();

	const alignments = [
		{ value: 'day', label: 'Trial day' },
		{ value: 'date', label: 'Date' }
	] as const;

	// "label" stands alone; "short" goes on a chip under "Show first" or "Show last"
	const ranges = {
		day: [
			{ value: 'all', label: 'All', short: 'All' },
			{ value: '7', label: 'First 7 days', short: '7 days' },
			{ value: '14', label: 'First 14 days', short: '14 days' },
			{ value: '30', label: 'First 30 days', short: '30 days' }
		],
		date: [
			{ value: 'all', label: 'All', short: 'All' },
			{ value: '1', label: 'Last 24 h', short: '24 h' },
			{ value: '7', label: 'Last 7 days', short: '7 days' },
			{ value: '30', label: 'Last 30 days', short: '30 days' }
		]
	};

	// Selected trial ID -> color slot. A trial keeps its slot while others are toggled.
	function initialSelection(): Record<string, number> {
		const current = trials.filter(isCurrent);
		const initial = (current.length > 0 ? current : trials).slice(0, MAX_TRIALS);
		return Object.fromEntries(initial.map((trial, index) => [trial.id, index + 1]));
	}

	let selection = $state(initialSelection());
	let shownMetrics = $state<MetricKey[]>(['c_temp', 'RH']);
	let xMode = $state<'day' | 'date'>('day');
	// Whether measurements share charts in pairs, each with its own y-axis
	let paired = $state(true);
	let advanced = $state(false);
	let dayRange = $state('all');
	let dateRange = $state('all');
	// Bumped to redraw the charts, which resets their zoom
	let zoomReset = $state(0);

	// Running trials and finished ones get their own lines of chips
	const trialGroups = $derived(
		[
			{ label: 'Current trials', trials: trials.filter(isCurrent) },
			{ label: 'Completed trials', trials: trials.filter((trial) => !isCurrent(trial)) }
		].filter((group) => group.trials.length > 0)
	);

	const selected = $derived(trials.filter((trial) => trial.id in selection));
	const full = $derived(selected.length >= MAX_TRIALS);
	const visibleMetrics = $derived(metrics.filter((metric) => shownMetrics.includes(metric.key)));
	const range = $derived(xMode === 'day' ? dayRange : dateRange);

	const rangeLabel = $derived(ranges[xMode].find((option) => option.value === range)!.label);

	// Advanced settings that aren't the default, so closing them doesn't hide their effect
	const changed = $derived(
		[
			xMode === 'date' ? 'Aligned by date' : '',
			range === 'all' ? '' : rangeLabel,
			paired ? '' : 'Separate graphs'
		]
			.filter(Boolean)
			.join(', ')
	);

	function toggleTrial(trialId: string) {
		if (trialId in selection) {
			delete selection[trialId];
		} else if (!full) {
			const used = Object.values(selection);
			let slot = 1;
			while (used.includes(slot)) slot++;
			selection[trialId] = slot;
		}
	}

	function toggleMetric(key: MetricKey) {
		shownMetrics = shownMetrics.includes(key)
			? shownMetrics.filter((shown) => shown !== key)
			: [...shownMetrics, key];
	}

	// The readings inside the chosen range
	function inRange(trial: Trial): Reading[] {
		const readings = readingsFor(trial);
		if (range === 'all') return readings;
		const days = Number(range);
		if (xMode === 'day') {
			const end = dateStart(trial.startDate) + days * DAY_MS;
			return readings.filter((reading) => reading.time < end);
		}
		const start = MOCK_NOW.getTime() - days * DAY_MS;
		return readings.filter((reading) => reading.time >= start);
	}

	const slices = $derived(selected.map((trial) => ({ trial, readings: inRange(trial) })));
	const hasData = $derived(slices.some((slice) => slice.readings.length > 0));

	const canPair = $derived(visibleMetrics.length > 1);

	const charts = $derived.by(() => {
		void zoomReset;
		const size = paired ? 2 : 1;
		const groups = [];
		for (let i = 0; i < visibleMetrics.length; i += size) {
			groups.push(visibleMetrics.slice(i, i + size));
		}
		return groups.map((measures) => ({
			key: measures.map((metric) => metric.key).join('+'),
			measures,
			series: slices.flatMap(({ trial, readings }) =>
				measures.map(
					(metric, axis): Series => ({
						id: `${trial.id}-${metric.key}`,
						name: trial.name,
						axis,
						color: `--series-${selection[trial.id]}`,
						data: readings.map((reading) => [
							xMode === 'day'
								? (reading.time - dateStart(trial.startDate)) / DAY_MS
								: reading.time,
							reading[metric.key]
						])
					})
				)
			)
		}));
	});

	// Quotes a CSV field. Text starting like a formula is prefixed so spreadsheets don't run it.
	function csvText(value: string): string {
		const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
		return `"${safe.replaceAll('"', '""')}"`;
	}

	function downloadCsv() {
		// Kiosk mode leaves the device out, as there's only this one
		const withDevice = !kiosk.current;
		const lines = [`trial,${withDevice ? 'device,' : ''}time_utc,day,metric,value`];
		for (const { trial, readings } of slices) {
			for (const reading of readings) {
				const day = Math.floor((reading.time - dateStart(trial.startDate)) / DAY_MS);
				for (const metric of visibleMetrics) {
					const value = reading[metric.key];
					if (value === null) continue;
					lines.push(
						[
							csvText(trial.name),
							...(withDevice ? [csvText(trial.deviceName)] : []),
							new Date(reading.time).toISOString(),
							day,
							metric.key,
							value.toFixed(2)
						].join(',')
					);
				}
			}
		}
		save(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }), 'csv');
	}

	function save(file: Blob, extension: string) {
		const url = URL.createObjectURL(file);
		const link = document.createElement('a');
		link.href = url;
		link.download = `${title.replace(/[^\p{L}\p{N}]+/gu, '-')}.${extension}`;
		link.click();
		URL.revokeObjectURL(url);
	}

	// Chart components by key, for drawing them into an image
	const drawn: Record<string, ReturnType<typeof TimeSeriesChart> | undefined> = $state({});
	let container = $state<HTMLDivElement>();
	let imageFailed = $state(false);

	// A trial's color as drawn on a white background
	function lightColor(slot: number): string {
		const probe = container!.appendChild(document.createElement('span'));
		probe.style.cssText = `color-scheme: light; color: var(--series-${slot}); display: none`;
		const color = getComputedStyle(probe).color;
		probe.remove();
		return color;
	}

	async function downloadImage() {
		const image = await chartImage(
			title,
			selected.map((trial) => ({ name: trial.name, color: lightColor(selection[trial.id]) })),
			charts.map(
				(chart): DrawChart =>
					(width, height, ratio) =>
						drawn[chart.key]?.toCanvas(width, height, ratio)
			),
			getComputedStyle(container!).getPropertyValue('--m3-font')
		);
		imageFailed = !image;
		if (image) save(image, 'png');
	}
</script>

<div class="compare" bind:this={container}>
	<div class="picker">
		<div class="filter trials" role="group" aria-labelledby="{id}-trials">
			<span class="filter-label" id="{id}-trials">Trials</span>
			<div class="trial-groups">
				{#each trialGroups as group (group.label)}
					<div class="chips" role="group" aria-label={group.label}>
						{#each group.trials as trial (trial.id)}
							{@const on = trial.id in selection}
							<!-- A selected chip shows its line color, which makes the chips the legend -->
							<Chip
								variant="general"
								selected={on}
								aria-pressed={on}
								disabled={!on && full}
								onclick={() => toggleTrial(trial.id)}
							>
								<span class="trial-chip">
									{#if on}
										<span class="key" style:background="var(--series-{selection[trial.id]})"></span>
									{/if}
									{trial.name}
								</span>
							</Chip>
						{/each}
					</div>
				{/each}
			</div>
			{#if full && trials.length > MAX_TRIALS}
				<p class="hint">
					Up to {MAX_TRIALS} trials can be compared at once. Deselect one to add another.
				</p>
			{/if}
		</div>

		<div class="side">
			<div class="side-row">
				<div class="filter" role="group" aria-labelledby="{id}-metrics">
					<span class="filter-label" id="{id}-metrics">Measurements</span>
					<div class="chips">
						{#each metrics as metric (metric.key)}
							{@const on = shownMetrics.includes(metric.key)}
							<Chip
								variant="general"
								selected={on}
								icon={on ? iconCheck : undefined}
								aria-pressed={on}
								onclick={() => toggleMetric(metric.key)}
							>
								{metric.label}
							</Chip>
						{/each}
					</div>
				</div>
				<div class="toggle-button">
					<Button
						variant={advanced ? 'tonal' : 'text'}
						iconType="full"
						title="Advanced options"
						aria-label="Advanced options"
						aria-expanded={advanced}
						aria-controls="{id}-advanced"
						onclick={() => (advanced = !advanced)}
					>
						<Icon icon={iconTune} />
					</Button>
				</div>
			</div>
			{#if !advanced && changed}
				<span class="changed">{changed}</span>
			{/if}
		</div>
	</div>

	<!-- Empty, and so hidden, until the options are opened -->
	<div class="options" id="{id}-advanced">
		{#if advanced}
			<div class="filter" role="group" aria-labelledby="{id}-axis">
				<span class="filter-label" id="{id}-axis">Align by</span>
				<div class="chips">
					{#each alignments as option (option.value)}
						<Chip
							variant="general"
							selected={xMode === option.value}
							aria-pressed={xMode === option.value}
							onclick={() => (xMode = option.value)}
						>
							{option.label}
						</Chip>
					{/each}
				</div>
			</div>

			<div class="filter" role="group" aria-labelledby="{id}-range">
				<span class="filter-label" id="{id}-range">
					Show {xMode === 'day' ? 'first' : 'last'}
				</span>
				<div class="chips">
					{#each ranges[xMode] as option (option.value)}
						<Chip
							variant="general"
							selected={range === option.value}
							aria-pressed={range === option.value}
							onclick={() => {
								if (xMode === 'day') dayRange = option.value;
								else dateRange = option.value;
								zoomReset++;
							}}
						>
							{option.short}
						</Chip>
					{/each}
				</div>
			</div>

			<div class="filter" role="group" aria-labelledby="{id}-layout">
				<span class="filter-label" id="{id}-layout">Layout</span>
				<div class="chips">
					<!-- Needs a second measurement to share the chart with -->
					<Chip
						variant="general"
						selected={paired && canPair}
						aria-pressed={paired && canPair}
						disabled={!canPair}
						onclick={() => (paired = true)}
					>
						Two per graph
					</Chip>
					<Chip
						variant="general"
						selected={!paired || !canPair}
						aria-pressed={!paired || !canPair}
						onclick={() => (paired = false)}
					>
						Separate
					</Chip>
				</div>
			</div>
		{/if}
	</div>

	{#if selected.length === 0}
		<p class="empty">Select a trial to see its data</p>
	{:else if visibleMetrics.length === 0}
		<p class="empty">Select a measurement to see its data</p>
	{:else}
		{#if hasData}
			<div class="charts">
				{#each charts as chart (chart.key)}
					<TimeSeriesChart
						bind:this={drawn[chart.key]}
						measures={chart.measures}
						series={chart.series}
						{xMode}
						group="{id}-charts"
					/>
				{/each}
			</div>
			<div class="chart-actions">
				<p class="hint">Pinch or Ctrl + scroll to zoom, and drag to pan</p>
				<Button variant="text" onclick={() => zoomReset++}>Reset zoom</Button>
				<Button variant="text" iconType="left" onclick={downloadImage}>
					<Icon icon={iconDownload} />
					Download image
				</Button>
				<Button variant="text" iconType="left" onclick={downloadCsv}>
					<Icon icon={iconDownload} />
					Download CSV
				</Button>
			</div>
			{#if imageFailed}
				<p class="failed" role="alert">The image couldn't be created</p>
			{/if}
		{:else}
			<p class="empty">No readings in this range</p>
		{/if}
	{/if}
</div>

<style>
	.compare {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.filter {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.filter-label {
		@apply --m3-label-large;
		color: var(--m3c-on-surface-variant);
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.trial-groups {
		display: flex;
		flex-direction: column;
		/* Wider than the gap between wrapped chips, so the two groups read apart */
		gap: 1rem;
	}

	.compare {
		container-type: inline-size;
	}

	.picker {
		display: flex;
		align-items: flex-start;
		gap: 1.25rem 3rem;
	}

	/* Takes its natural width when there's room, and wraps when there isn't */
	.trials {
		flex: 0 1 auto;
		min-width: 0;
	}

	.side {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		flex: none;
	}

	.side-row {
		display: flex;
		align-items: flex-end;
		gap: 0.75rem;
	}

	.options {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 2rem;
	}

	.options:empty {
		display: none;
	}

	/* Centers the 40px button on the 32px chips */
	.toggle-button {
		margin-block: -0.25rem;
	}

	@container (width < 900px) {
		.picker {
			flex-direction: column;
		}

		.side {
			flex: auto;
		}

		.side-row {
			flex-wrap: wrap;
		}
	}

	.changed {
		@apply --m3-body-medium;
		color: var(--m3c-on-surface-variant);
	}

	.hint {
		@apply --m3-body-small;
		margin: 0;
		color: var(--m3c-on-surface-variant);
	}

	.empty {
		@apply --m3-body-large;
		color: var(--m3c-on-surface-variant);
	}

	.trial-chip {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.key {
		width: 1rem;
		height: 0.25rem;
		border-radius: 0.125rem;
		flex-shrink: 0;
	}

	.failed {
		@apply --m3-body-medium;
		margin: 0;
		color: var(--m3c-error);
	}

	.charts {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.chart-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	.chart-actions .hint {
		margin-inline-end: auto;
	}
</style>
