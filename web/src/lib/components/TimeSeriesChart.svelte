<script lang="ts" module>
	export interface Series {
		id: string;
		name: string;
		// Which of the chart's measurements this is: 0 on the left axis, 1 on the right
		axis: number;
		// A CSS custom property, e.g. '--series-1'
		color: string;
		// [x, value] pairs. A null value breaks the line.
		data: [number, number | null][];
	}

	// The charts drawn in each group. echarts.connect would sync them, but it matches the
	// cursor by line number, which fails when charts have different numbers of lines.
	const groups: Record<string, ECharts[] | undefined> = {};

	// Shows one chart's cursor and zoom on the others in its group
	function link(chart: ECharts, group: string): () => void {
		const members = (groups[group] ??= []);
		members.push(chart);
		const others = () => members.filter((other) => other !== chart);

		// The cursor follows the time under the pointer. Touches arrive as these events too.
		const point = ({ offsetX }: { offsetX: number }) => {
			const time = chart.convertFromPixel({ xAxisIndex: 0 }, offsetX);
			for (const other of others()) {
				const x = other.convertToPixel({ xAxisIndex: 0 }, time);
				other.dispatchAction({ type: 'showTip', x, y: other.getHeight() / 2 });
			}
		};
		chart.getZr().on('mousemove', point);
		chart.getZr().on('click', point);
		chart.getZr().on('globalout', () => {
			for (const other of others()) {
				other.dispatchAction({ type: 'hideTip' });
				// Hiding the tooltip leaves its cursor line behind
				other.dispatchAction({ type: 'updateAxisPointer', currTrigger: 'leave' });
			}
		});

		chart.on('datazoom', () => {
			const { start, end } = zoomOf(chart);
			for (const other of others()) {
				const current = zoomOf(other);
				// Skipping charts already there stops them echoing back and forth
				if (Math.abs(current.start - start) < 0.001 && Math.abs(current.end - end) < 0.001) {
					continue;
				}
				other.dispatchAction({ type: 'dataZoom', start, end });
			}
		});

		return () => members.splice(members.indexOf(chart), 1);
	}

	// The stretch of the x-axis a chart shows, in percent
	function zoomOf(chart: ECharts): { start: number; end: number } {
		return (chart.getOption() as { dataZoom: { start: number; end: number }[] }).dataZoom[0];
	}
</script>

<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type { ECharts, EChartsCoreOption } from 'echarts/core';
	import { axisTitle, formatValue, type Metric } from '#lib/metrics.ts';
	import { formatClock } from '#lib/time-format.ts';

	let {
		measures,
		series,
		xMode,
		group,
		fill = false,
		measureColors = false,
		hour12 = false,
		markers = []
	}: {
		// One measurement, or two sharing the chart with a y-axis each
		measures: Metric[];
		series: Series[];
		// 'day': x is days since planting. 'date': x is a UTC timestamp.
		xMode: 'day' | 'date';
		// Charts in the same group share their cursor and zoom
		group: string;
		// Take the height of whatever holds it, instead of the usual one
		fill?: boolean;
		// Line colors say which measurement, so each axis title shows its color
		measureColors?: boolean;
		// Write clock times as 12-hour
		hour12?: boolean;
		// Moments to mark across the graph, such as a recipe change, at x-axis positions
		markers?: { x: number; label: string }[];
	} = $props();

	let element: HTMLDivElement;
	let probe: HTMLSpanElement;
	let chart = $state.raw<ECharts>();
	let library: typeof import('./echarts.ts') | undefined;

	const title = $derived(measures.map((m) => m.label).join(' and '));
	// Colour says which trial, so the line style says which axis
	const DASH = [5, 3];
	// Drawn after each axis title when there are two axes
	// Box-drawing lines join up, where dashes leave gaps in this font and look dashed
	const STYLE_KEYS = ['───', '– – –'];
	// Below this width there's less room around the plot
	const NARROW = 420;
	let width = $state(0);
	const narrow = $derived(width < NARROW);
	// Space beside the plot. The same on both sides and for every chart, so stacked x-axes
	// line up.
	const sideSpace = (compact: boolean) => (compact ? 44 : 64);

	// How many x-axis labels to aim for: as many as fit, so most days are numbered. ECharts
	// picks the nearest even step, and again after zooming.
	function xTicks(chartWidth: number): number {
		const plotWidth = chartWidth - 2 * sideSpace(chartWidth < NARROW);
		// Room each label needs, in pixels. Dates are longer than day numbers.
		return Math.max(2, Math.floor(plotWidth / (xMode === 'day' ? 22 : 52)));
	}
	let failed = $state(false);
	// Bumped when the color scheme changes, to redraw with the new colors
	let scheme = $state(0);

	const timeFormat = $derived(
		new Intl.DateTimeFormat('en-GB', {
			day: 'numeric',
			month: 'short',
			hour: hour12 ? 'numeric' : '2-digit',
			minute: '2-digit',
			hourCycle: hour12 ? 'h12' : 'h23'
		})
	);

	const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
	const clockFormat = $derived(
		new Intl.DateTimeFormat('en-GB', {
			hour: hour12 ? 'numeric' : '2-digit',
			minute: '2-digit',
			hourCycle: hour12 ? 'h12' : 'h23'
		})
	);

	// A date, or the time of day for the ticks between midnights when zoomed in
	function formatDateTick(x: number): string {
		const time = new Date(x);
		const midnight = time.getHours() === 0 && time.getMinutes() === 0;
		return (midnight ? dayFormat : clockFormat).format(time);
	}

	function formatX(x: number): string {
		if (xMode === 'date') return timeFormat.format(x);
		const day = Math.floor(x);
		const hour = Math.round((x - day) * 24);
		return `Day ${day}, ${formatClock(hour * 60, hour12)} UTC`;
	}

	// ECharts draws on a canvas, so it needs resolved colors rather than CSS variables
	function color(token: string, scheme = ''): string {
		// Setting a scheme resolves the tokens for it, whatever the page is using
		probe.style.colorScheme = scheme;
		probe.style.color = `var(${token})`;
		return getComputedStyle(probe).color;
	}

	// Series names are user input, so the tooltip is built from text nodes
	function tooltip(params: unknown): HTMLElement {
		const items = params as {
			seriesIndex: number;
			value: [number, number | null];
		}[];
		const root = document.createElement('div');
		if (items.length === 0) return root;

		const heading = root.appendChild(document.createElement('div'));
		heading.textContent = formatX(items[0].value[0]);

		for (const item of items) {
			const row = root.appendChild(document.createElement('div'));
			row.style.cssText = 'display: flex; align-items: center; gap: 8px';

			const line = series[item.seriesIndex];
			const measure = measures[line.axis];
			const key = row.appendChild(document.createElement('span'));
			key.style.cssText = 'width: 14px; border-top-width: 2px';
			key.style.borderTopStyle = line.axis === 0 ? 'solid' : 'dashed';
			key.style.borderTopColor = `var(${line.color})`;

			const value = row.appendChild(document.createElement('strong'));
			value.textContent =
				item.value[1] === null ? 'No data' : formatValue(measure, item.value[1]);

			const name = row.appendChild(document.createElement('span'));
			name.textContent = measures.length > 1 ? `${line.name}, ${measure.label}` : line.name;
		}
		return root;
	}

	function options(chartWidth: number, colorScheme = ''): EChartsCoreOption {
		// Tighter around the plot on narrow screens
		const compact = chartWidth < NARROW;
		const resolve = (token: string) => color(token, colorScheme);
		const ink = resolve('--m3c-on-surface');
		const grid = resolve('--m3c-surface-container-highest');
		// The page's own font, which M3 type styles take from this variable
		const fontFamily = getComputedStyle(element).getPropertyValue('--m3-font');
		const tickLabel = { color: ink, fontFamily, fontSize: compact ? 11 : 12 };
		const title = { color: ink, fontFamily, fontSize: compact ? 12 : 13 };
		// Ticks point into the plot, with unlabelled ones between
		const ticks = {
			axisLine: { show: true, onZero: false, lineStyle: { color: ink, width: 1 } },
			axisTick: { show: true, inside: true, length: 5, lineStyle: { color: ink } },
			minorTick: { show: true, splitNumber: 2, length: 3, lineStyle: { color: ink } },
			splitLine: { show: false }
		};
		const side = sideSpace(compact);

		return {
			animation: false,
			textStyle: { fontFamily },
			// The border closes the frame on the sides without an axis
			grid: {
				show: true,
				borderColor: ink,
				borderWidth: 1,
				left: side,
				right: side,
				top: 10,
				bottom: 46
			},
			tooltip: {
				trigger: 'axis',
				triggerOn: 'mousemove|click',
				confine: true,
				formatter: tooltip,
				backgroundColor: resolve('--m3c-surface'),
				borderColor: resolve('--m3c-outline'),
				borderWidth: 1,
				extraCssText: 'box-shadow: none; border-radius: 2px',
				textStyle: { color: ink, fontFamily, fontSize: 12 },
				axisPointer: { type: 'line', lineStyle: { color: resolve('--m3c-outline') } }
			},
			xAxis: {
				...ticks,
				type: xMode === 'date' ? 'time' : 'value',
				name: xMode === 'day' ? 'Trial day' : 'Date',
				nameLocation: 'middle',
				nameGap: 28,
				nameTextStyle: title,
				// Day 0 starts at the left edge, though readings begin partway through it
				min: xMode === 'day' ? 0 : 'dataMin',
				max:
					xMode === 'day' ? ({ max }: { max: number }) => Math.ceil(max) : ('dataMax' as const),
				minInterval: xMode === 'day' ? 1 : undefined,
				splitNumber: xTicks(chartWidth),
				axisLabel: {
					...tickLabel,
					hideOverlap: true,
					formatter:
						xMode === 'day'
							? // Zooming can leave part days at the ends, which go unlabelled
								(x: number) => (Math.abs(x - Math.round(x)) < 1e-6 ? String(x) : '')
							: (x: number) => formatDateTick(x)
				}
			},
			yAxis: measures.map((measure, index) => ({
				...ticks,
				type: 'value',
				position: index === 0 ? 'left' : 'right',
				// With measurement colors, the line key is drawn in the line's color
				name:
					axisTitle(measure) +
					(measureColors
						? `   {key|${STYLE_KEYS[measures.length > 1 ? index : 0]}}`
						: measures.length > 1
							? `   ${STYLE_KEYS[index]}`
							: ''),
				nameLocation: 'middle',
				nameRotate: 90,
				nameGap: compact ? 28 : 42,
				nameTextStyle: measureColors
					? {
							...title,
							rich: { key: { ...title, color: resolve(measure.color), fontWeight: 'bold' } }
						}
					: title,
				// Sensor values never sit near zero, so fit the axis to the data
				scale: true,
				splitNumber: 4,
				// Puts both axes' ticks at the same heights
				alignTicks: true,
				axisLabel: tickLabel,
				// One set of grid lines, which both axes' ticks sit on
				splitLine: {
					show: index === 0,
					// The frame is already there, and a grid line would draw over it
					showMinLine: false,
					showMaxLine: false,
					lineStyle: { color: grid }
				}
			})),
			// The wheel only zooms with Ctrl (which trackpad pinch sends), so the page can
			// still be scrolled with the pointer over a chart
			dataZoom: [
				{
					type: 'inside',
					zoomOnMouseWheel: 'ctrl',
					moveOnMouseWheel: false,
					preventDefaultMouseMove: false
				}
			],
			series: series.map((s, index) => {
				const lineColor = resolve(s.color);
				return {
					// Drawn once, with the first line
					markLine:
						index === 0 && markers.length > 0
							? {
									silent: true,
									symbol: 'none',
									lineStyle: { color: ink, width: 1.5, type: 'dotted' },
									// A backing keeps the label readable over the lines
									label: {
										...tickLabel,
										position: 'insideEndTop',
										formatter: '{b}',
										backgroundColor: resolve('--m3c-surface'),
										padding: [2, 4]
									},
									data: markers.map((marker) => ({ name: marker.label, xAxis: marker.x }))
								}
							: undefined,
					id: s.id,
					name: s.name,
					type: 'line',
					yAxisIndex: s.axis,
					data: s.data,
					showSymbol: false,
					connectNulls: false,
					sampling: 'lttb',
					lineStyle: { width: 1.25, color: lineColor, type: s.axis === 0 ? 'solid' : DASH },
					itemStyle: { color: lineColor }
				};
			})
		};
	}

	// Narrows or widens the stretch shown, around its middle. Below 1 zooms in.
	export function zoomBy(factor: number) {
		if (!chart) return;
		const { start, end } = zoomOf(chart);
		const span = Math.min(100, Math.max(2, (end - start) * factor));
		const from = Math.min(100 - span, Math.max(0, (start + end - span) / 2));
		chart.dispatchAction({ type: 'dataZoom', start: from, end: from + span });
	}

	// A drawing of the chart for saving as an image: light, at a fixed size, showing the
	// same zoomed stretch as on screen
	export function toCanvas(imageWidth: number, height: number, pixelRatio: number) {
		if (!chart || !library) return undefined;
		const zoom = zoomOf(chart);
		const holder = document.createElement('div');
		const copy = library.init(holder, undefined, { width: imageWidth, height });
		const drawn = options(imageWidth, 'light') as { dataZoom: object[] };
		drawn.dataZoom = [{ ...drawn.dataZoom[0], start: zoom.start, end: zoom.end }];
		copy.setOption(drawn);
		const canvas = copy.renderToCanvas({ pixelRatio, backgroundColor: '#fff' });
		copy.dispose();
		return canvas;
	}

	onMount(() => {
		let disposed = false;
		let observer: ResizeObserver | undefined;
		let unlink: (() => void) | undefined;
		const media = matchMedia('(prefers-color-scheme: dark)');
		const onSchemeChange = () => scheme++;
		media.addEventListener('change', onSchemeChange);

		// ECharts swallows every wheel event over a zoomable chart, even ones it ignores.
		// Only let it see the ones that zoom, so the rest still scroll the page.
		const passWheel = (event: Event) => {
			if (!(event as WheelEvent).ctrlKey) event.stopPropagation();
		};
		element.addEventListener('wheel', passWheel, { capture: true, passive: true });

		(async () => {
			const [echarts] = await Promise.all([import('./echarts.ts'), document.fonts.ready]);
			if (disposed) return;
			library = echarts;
			const instance = echarts.init(element);
			unlink = link(instance, group);
			observer = new ResizeObserver(() => {
				width = element.clientWidth;
				instance.resize();
			});
			observer.observe(element);
			width = element.clientWidth;
			chart = instance;
		})().catch((error) => {
			console.error(error);
			failed = true;
		});

		return () => {
			disposed = true;
			element.removeEventListener('wheel', passWheel, { capture: true });
			media.removeEventListener('change', onSchemeChange);
			observer?.disconnect();
			unlink?.();
			chart?.dispose();
		};
	});

	$effect(() => {
		void scheme;
		// Replaces everything, which also resets the zoom
		// A full redraw only when the margins change, as it also resets the zoom
		void narrow;
		chart?.setOption(
			options(untrack(() => width)),
			{ notMerge: true }
		);
	});

	// Other width changes just refit the x-axis labels
	$effect(() => {
		chart?.setOption({ xAxis: { splitNumber: xTicks(width) } });
	});
</script>

<figure class:fill>
	{#if failed}
		<p class="error">The chart couldn't be loaded</p>
	{/if}
	<div
		class="plot"
		role="img"
		aria-label="{title} over time for the selected trials"
		bind:this={element}
	></div>
	<span class="probe" bind:this={probe}></span>
</figure>

<style>
	figure {
		margin: 0;
		min-width: 0;
	}

	.plot {
		height: 18rem;
	}

	.fill,
	.fill .plot {
		height: 100%;
	}

	.error {
		@apply --m3-body-medium;
		color: var(--m3c-error);
	}

	.probe {
		display: none;
	}
</style>
