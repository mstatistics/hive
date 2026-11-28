<script lang="ts">
	import { Button, Chip, ConnectedButtons, Icon } from 'm3-svelte';
	import iconCheck from '@ktibow/iconset-material-symbols/check';
	import iconDownload from '@ktibow/iconset-material-symbols/download';
	import TimeSeriesChart, { type Series } from './TimeSeriesChart.svelte';
	import { MOCK_NOW, type Trial } from '#lib/mock.ts';
	import { latestReading, readingsFor, type Reading } from '#lib/mock-readings.ts';
	import { formatValue, metrics, type MetricKey } from '#lib/metrics.ts';
	import { dateStart, isCurrent } from '#lib/trials.ts';

	// The trials of one experiment, in display order
	let { trials, title }: { trials: Trial[]; title: string } = $props();

	const MAX_TRIALS = 8;
	const HOUR_MS = 3_600_000;
	const DAY_MS = 24 * HOUR_MS;
	const id = $props.id();

	const ranges = {
		day: [
			{ value: 'all', label: 'All' },
			{ value: '7', label: 'First 7 days' },
			{ value: '14', label: 'First 14 days' },
			{ value: '30', label: 'First 30 days' }
		],
		date: [
			{ value: 'all', label: 'All' },
			{ value: '1', label: 'Last 24 h' },
			{ value: '7', label: 'Last 7 days' },
			{ value: '30', label: 'Last 30 days' }
		]
	};

	// Selected trial ID -> color slot. A trial keeps its slot while others are toggled.
	function initialSelection(): Record<string, number> {
		const current = trials.filter(isCurrent);
		const initial = (current.length > 0 ? current : trials).slice(0, MAX_TRIALS);
		return Object.fromEntries(initial.map((trial, index) => [trial.id, index + 1]));
	}

	let selection = $state(initialSelection());
	let shownMetrics = $state<MetricKey[]>(['c_temp']);
	let xMode = $state<'day' | 'date'>('day');
	let dayRange = $state('all');
	let dateRange = $state('all');
	// Bumped to redraw the charts, which resets their zoom
	let zoomReset = $state(0);

	const selected = $derived(trials.filter((trial) => trial.id in selection));
	const full = $derived(selected.length >= MAX_TRIALS);
	const visibleMetrics = $derived(metrics.filter((metric) => shownMetrics.includes(metric.key)));
	const range = $derived(xMode === 'day' ? dayRange : dateRange);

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

	const charts = $derived.by(() => {
		void zoomReset;
		return visibleMetrics.map((metric) => ({
			metric,
			series: slices.map(
				({ trial, readings }): Series => ({
					id: trial.id,
					name: trial.name,
					color: `--series-${selection[trial.id]}`,
					data: readings.map((reading) => [
						xMode === 'day' ? (reading.time - dateStart(trial.startDate)) / DAY_MS : reading.time,
						reading[metric.key]
					])
				})
			)
		}));
	});

	const timeFormat = new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'UTC'
	});

	// Quotes a CSV field. Text starting like a formula is prefixed so spreadsheets don't run it.
	function csvText(value: string): string {
		const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
		return `"${safe.replaceAll('"', '""')}"`;
	}

	function downloadCsv() {
		const lines = ['trial,device,time_utc,day,metric,value'];
		for (const { trial, readings } of slices) {
			for (const reading of readings) {
				const day = Math.floor((reading.time - dateStart(trial.startDate)) / DAY_MS);
				for (const metric of visibleMetrics) {
					const value = reading[metric.key];
					if (value === null) continue;
					lines.push(
						[
							csvText(trial.name),
							csvText(trial.deviceName),
							new Date(reading.time).toISOString(),
							day,
							metric.key,
							value.toFixed(2)
						].join(',')
					);
				}
			}
		}
		const url = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }));
		const link = document.createElement('a');
		link.href = url;
		link.download = `${title.replace(/[^\p{L}\p{N}]+/gu, '-')}.csv`;
		link.click();
		URL.revokeObjectURL(url);
	}
</script>

<div class="compare">
	<div class="filter" role="group" aria-labelledby="{id}-trials">
		<span class="filter-label" id="{id}-trials">Trials</span>
		<div class="chips">
			{#each trials as trial (trial.id)}
				{@const on = trial.id in selection}
				<Chip
					variant="general"
					selected={on}
					icon={on ? iconCheck : undefined}
					aria-pressed={on}
					disabled={!on && full}
					onclick={() => toggleTrial(trial.id)}
				>
					{trial.name}
				</Chip>
			{/each}
		</div>
		{#if full && trials.length > MAX_TRIALS}
			<p class="hint">
				Up to {MAX_TRIALS} trials can be compared at once. Deselect one to add another.
			</p>
		{/if}
	</div>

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

	<div class="axis-controls">
		<div class="filter" role="radiogroup" aria-labelledby="{id}-axis">
			<span class="filter-label" id="{id}-axis">Align by</span>
			<div>
				<ConnectedButtons>
					<!-- Button hides a radio placed inside it and styles itself when it's checked -->
					<Button label variant="tonal">
						<input type="radio" name="{id}-axis" value="day" bind:group={xMode} />
						Day of trial
					</Button>
					<Button label variant="tonal">
						<input type="radio" name="{id}-axis" value="date" bind:group={xMode} />
						Date
					</Button>
				</ConnectedButtons>
			</div>
		</div>

		<div class="filter" role="group" aria-labelledby="{id}-range">
			<span class="filter-label" id="{id}-range">Range</span>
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
						{option.label}
					</Chip>
				{/each}
			</div>
		</div>
	</div>

	{#if selected.length === 0}
		<p class="empty">Select a trial to see its data</p>
	{:else if visibleMetrics.length === 0}
		<p class="empty">Select a measurement to see its data</p>
	{:else}
		<!-- Doubles as the chart legend, and shows values without hovering or tapping -->
		<div class="legend">
			<table>
				<thead>
					<tr>
						<th scope="col">Latest reading</th>
						{#each visibleMetrics as metric (metric.key)}
							<th scope="col" class="number">{metric.label}</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each selected as trial (trial.id)}
						{@const latest = latestReading(trial)}
						<tr>
							<th scope="row">
								<span class="series">
									<span class="key" style:background="var(--series-{selection[trial.id]})"></span>
									<span>
										<span class="trial-name">{trial.name}</span>
										<span class="when">
											{latest ? `${timeFormat.format(latest.time)} UTC` : 'No readings yet'}
										</span>
									</span>
								</span>
							</th>
							{#each visibleMetrics as metric (metric.key)}
								{@const value = latest?.[metric.key]}
								<td class="number">{value == null ? '–' : formatValue(metric, value)}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		{#if hasData}
			<div class="charts">
				{#each charts as chart (chart.metric.key)}
					<TimeSeriesChart metric={chart.metric} series={chart.series} {xMode} group="{id}-charts" />
				{/each}
			</div>
			<div class="chart-actions">
				<p class="hint">Pinch or Ctrl + scroll to zoom, and drag to pan</p>
				<Button variant="text" onclick={() => zoomReset++}>Reset zoom</Button>
				<Button variant="text" iconType="left" onclick={downloadCsv}>
					<Icon icon={iconDownload} />
					Download CSV
				</Button>
			</div>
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

	.axis-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1.25rem 2.5rem;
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

	.legend {
		overflow-x: auto;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th,
	td {
		@apply --m3-body-medium;
		padding: 0.5rem 0.75rem 0.5rem 0;
		text-align: start;
		border-bottom: 1px solid var(--m3c-outline-variant);
	}

	thead th {
		@apply --m3-label-medium;
		color: var(--m3c-on-surface-variant);
	}

	tbody th {
		font-weight: inherit;
	}

	.series {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	/* Keyboard focus on the visually hidden radios needs to show on their buttons */
	.axis-controls :global(label:has(input:focus-visible)) {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: -3px;
	}

	.number {
		text-align: end;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}

	.key {
		width: 1rem;
		height: 0.25rem;
		border-radius: 0.125rem;
		flex-shrink: 0;
	}

	.trial-name,
	.when {
		display: block;
	}

	.when {
		@apply --m3-body-small;
		color: var(--m3c-on-surface-variant);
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
