import { chartImage, type DrawChart } from './chart-image.ts';
import { metrics, type MetricKey } from './metrics.ts';
import { MOCK_NOW, type Trial } from './mock.ts';
import { readingsFor, type Reading } from './mock-readings.ts';
import { dateStart, isCurrent } from './trials.ts';
import type { Series } from './components/TimeSeriesChart.svelte';

export const MAX_TRIALS = 8;
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export const alignments = [
	{ value: 'day', label: 'Trial day' },
	{ value: 'date', label: 'Date' }
] as const;

export type XMode = (typeof alignments)[number]['value'];

// "label" stands alone; "short" goes on a button under "Show first" or "Show last"
export const ranges = {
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

// Quotes a CSV field. Text starting like a formula is prefixed so spreadsheets don't run it.
function csvText(value: string): string {
	const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
	return `"${safe.replaceAll('"', '""')}"`;
}

// A trial's color as drawn on a white background
function lightColor(container: HTMLElement, slot: number): string {
	const probe = container.appendChild(document.createElement('span'));
	probe.style.cssText = `color-scheme: light; color: var(--series-${slot}); display: none`;
	const color = getComputedStyle(probe).color;
	probe.remove();
	return color;
}

export const fileName = (title: string, extension: string) =>
	`${title.replace(/[^\p{L}\p{N}]+/gu, '-')}.${extension}`;

// What the graphs show: which trials and measurements, and how. The website and the
// touchscreen share it.
export class Compare {
	#trials: () => Trial[];

	// Selected trial ID -> color slot. A trial keeps its slot while others are toggled.
	selection = $state<Record<string, number>>({});
	shownMetrics = $state<MetricKey[]>(['c_temp', 'RH']);
	xMode = $state<XMode>('day');
	// Whether measurements share charts in pairs, each with its own y-axis
	paired = $state(true);
	dayRange = $state('all');
	dateRange = $state('all');
	// Bumped to redraw the charts, which resets their zoom
	zoomReset = $state(0);

	// The trials of one experiment, in display order
	constructor(trials: () => Trial[]) {
		this.#trials = trials;
		const current = trials().filter(isCurrent);
		const initial = (current.length > 0 ? current : trials()).slice(0, MAX_TRIALS);
		this.selection = Object.fromEntries(initial.map((trial, index) => [trial.id, index + 1]));
	}

	// Running trials and finished ones are listed separately
	trialGroups = $derived.by(() => {
		const trials = this.#trials();
		return [
			{ label: 'Current trials', trials: trials.filter(isCurrent) },
			{ label: 'Completed trials', trials: trials.filter((trial) => !isCurrent(trial)) }
		].filter((group) => group.trials.length > 0);
	});

	selected = $derived.by(() => this.#trials().filter((trial) => trial.id in this.selection));
	full = $derived(this.selected.length >= MAX_TRIALS);
	visibleMetrics = $derived(metrics.filter((metric) => this.shownMetrics.includes(metric.key)));
	range = $derived(this.xMode === 'day' ? this.dayRange : this.dateRange);
	rangeLabel = $derived(ranges[this.xMode].find((option) => option.value === this.range)!.label);
	slices = $derived(this.selected.map((trial) => ({ trial, readings: this.#inRange(trial) })));
	hasData = $derived(this.slices.some((slice) => slice.readings.length > 0));
	// Whether any graph is showing, which can then be saved or have its zoom reset
	hasGraph = $derived(this.visibleMetrics.length > 0 && this.hasData);

	charts = $derived.by(() => {
		void this.zoomReset;
		const size = this.paired ? 2 : 1;
		const groups = [];
		for (let i = 0; i < this.visibleMetrics.length; i += size) {
			groups.push(this.visibleMetrics.slice(i, i + size));
		}
		return groups.map((measures) => ({
			key: measures.map((metric) => metric.key).join('+'),
			measures,
			series: this.slices.flatMap(({ trial, readings }) =>
				measures.map(
					(metric, axis): Series => ({
						id: `${trial.id}-${metric.key}`,
						name: trial.name,
						axis,
						color: `--series-${this.selection[trial.id]}`,
						data: readings.map((reading) => [
							this.xMode === 'day'
								? (reading.time - dateStart(trial.startDate)) / DAY_MS
								: reading.time,
							reading[metric.key]
						])
					})
				)
			)
		}));
	});

	// The readings inside the chosen range
	#inRange(trial: Trial): Reading[] {
		const readings = readingsFor(trial);
		if (this.range === 'all') return readings;
		const days = Number(this.range);
		if (this.xMode === 'day') {
			const end = dateStart(trial.startDate) + days * DAY_MS;
			return readings.filter((reading) => reading.time < end);
		}
		const start = MOCK_NOW.getTime() - days * DAY_MS;
		return readings.filter((reading) => reading.time >= start);
	}

	toggleTrial(trialId: string) {
		if (trialId in this.selection) {
			delete this.selection[trialId];
		} else if (!this.full) {
			const used = Object.values(this.selection);
			let slot = 1;
			while (used.includes(slot)) slot++;
			this.selection[trialId] = slot;
		}
	}

	// With a limit, adding past it drops the measurement picked longest ago
	toggleMetric(key: MetricKey, limit = Infinity) {
		if (this.shownMetrics.includes(key)) {
			this.shownMetrics = this.shownMetrics.filter((shown) => shown !== key);
		} else {
			this.shownMetrics = [...this.shownMetrics, key].slice(-limit);
		}
	}

	setRange(value: string) {
		if (this.xMode === 'day') this.dayRange = value;
		else this.dateRange = value;
		this.zoomReset++;
	}

	csv(withDevice: boolean): Blob {
		const lines = [`trial,${withDevice ? 'device,' : ''}time_utc,day,metric,value`];
		for (const { trial, readings } of this.slices) {
			for (const reading of readings) {
				const day = Math.floor((reading.time - dateStart(trial.startDate)) / DAY_MS);
				for (const metric of this.visibleMetrics) {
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
		return new Blob([lines.join('\n') + '\n'], { type: 'text/csv' });
	}

	// The graphs on screen as one image. "draw" gives each chart's drawing function by key,
	// and "container" is an element to read the theme from.
	// "unkeyed" names the trials without line colors, for when color says something else.
	image(
		title: string,
		draw: (key: string) => DrawChart,
		container: HTMLElement,
		unkeyed = false
	) {
		return chartImage(
			title,
			this.selected.map((trial) => ({
				name: trial.name,
				color: unkeyed ? 'transparent' : lightColor(container, this.selection[trial.id])
			})),
			this.charts.map((chart) => draw(chart.key)),
			getComputedStyle(container).getPropertyValue('--m3-font')
		);
	}
}

// Saves a file through the browser
export function downloadFile(file: Blob, name: string) {
	const url = URL.createObjectURL(file);
	const link = document.createElement('a');
	link.href = url;
	link.download = name;
	link.click();
	URL.revokeObjectURL(url);
}

// Where the touchscreen's files will go. Saving to a flash drive isn't built yet, so for
// now they go nowhere.
export function saveToDrive(file: Blob, name: string) {
	void file;
	void name;
}
