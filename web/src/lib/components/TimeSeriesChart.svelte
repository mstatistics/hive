<script lang="ts" module>
	export interface Series {
		id: string;
		name: string;
		// A CSS custom property, e.g. '--series-1'
		color: string;
		// [x, value] pairs. A null value breaks the line.
		data: [number, number | null][];
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import type { ECharts, EChartsCoreOption } from 'echarts/core';
	import { formatValue, type Metric } from '#lib/metrics.ts';

	let {
		metric,
		series,
		xMode,
		group
	}: {
		metric: Metric;
		series: Series[];
		// 'day': x is days since planting. 'date': x is a UTC timestamp.
		xMode: 'day' | 'date';
		// Charts in the same group share their cursor and zoom
		group: string;
	} = $props();

	let element: HTMLDivElement;
	let probe: HTMLSpanElement;
	let chart = $state.raw<ECharts>();
	let failed = $state(false);
	// Bumped when the color scheme changes, to redraw with the new colors
	let scheme = $state(0);

	const timeFormat = new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	});

	function formatX(x: number): string {
		if (xMode === 'date') return timeFormat.format(x);
		const day = Math.floor(x);
		const hour = Math.round((x - day) * 24);
		return `Day ${day}, ${String(hour).padStart(2, '0')}:00 UTC`;
	}

	// ECharts draws on a canvas, so it needs resolved colors rather than CSS variables
	function color(token: string): string {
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

			const key = row.appendChild(document.createElement('span'));
			key.style.cssText = 'width: 12px; height: 2px';
			key.style.background = `var(${series[item.seriesIndex].color})`;

			const value = row.appendChild(document.createElement('strong'));
			value.textContent =
				item.value[1] === null ? 'No data' : formatValue(metric, item.value[1]);

			const name = row.appendChild(document.createElement('span'));
			name.textContent = series[item.seriesIndex].name;
		}
		return root;
	}

	function options(): EChartsCoreOption {
		const text = color('--m3c-on-surface-variant');
		const grid = color('--m3c-surface-container-highest');
		const axisLine = color('--m3c-outline-variant');
		// The page itself sets no font; M3 type styles take it from this variable
		const fontFamily = getComputedStyle(element).getPropertyValue('--m3-font');
		const axisLabel = { color: text, fontFamily, fontSize: 12, hideOverlap: true };

		return {
			animation: false,
			textStyle: { fontFamily },
			grid: { left: 4, right: 12, top: 12, bottom: 4, containLabel: true },
			tooltip: {
				trigger: 'axis',
				triggerOn: 'mousemove|click',
				confine: true,
				formatter: tooltip,
				backgroundColor: color('--m3c-surface-container-high'),
				borderWidth: 0,
				textStyle: { color: color('--m3c-on-surface'), fontFamily, fontSize: 12 },
				axisPointer: { type: 'line', lineStyle: { color: color('--m3c-outline') } }
			},
			xAxis: {
				type: xMode === 'date' ? 'time' : 'value',
				min: 'dataMin',
				max: 'dataMax',
				minInterval: xMode === 'day' ? 1 : undefined,
				axisLabel: {
					...axisLabel,
					...(xMode === 'day' && { formatter: (x: number) => `Day ${Math.round(x)}` })
				},
				axisLine: { lineStyle: { color: axisLine } },
				axisTick: { show: false },
				splitLine: { show: false }
			},
			yAxis: {
				type: 'value',
				// Sensor values never sit near zero, so fit the axis to the data
				scale: true,
				splitNumber: 4,
				axisLabel,
				splitLine: { lineStyle: { color: grid } }
			},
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
			series: series.map((s) => {
				const lineColor = color(s.color);
				return {
					id: s.id,
					name: s.name,
					type: 'line',
					data: s.data,
					showSymbol: false,
					connectNulls: false,
					sampling: 'lttb',
					lineStyle: { width: 2, color: lineColor },
					itemStyle: { color: lineColor }
				};
			})
		};
	}

	onMount(() => {
		let disposed = false;
		let observer: ResizeObserver | undefined;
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
			const instance = echarts.init(element);
			instance.group = group;
			echarts.connect(group);
			observer = new ResizeObserver(() => instance.resize());
			observer.observe(element);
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
			chart?.dispose();
		};
	});

	$effect(() => {
		void scheme;
		// Replaces everything, which also resets the zoom
		chart?.setOption(options(), { notMerge: true });
	});
</script>

<figure>
	<figcaption>{metric.label} ({metric.unit})</figcaption>
	{#if failed}
		<p class="error">The chart couldn't be loaded</p>
	{/if}
	<div
		class="plot"
		role="img"
		aria-label="{metric.label} over time for the selected trials"
		bind:this={element}
	></div>
	<span class="probe" bind:this={probe}></span>
</figure>

<style>
	figure {
		margin: 0;
		min-width: 0;
	}

	figcaption {
		@apply --m3-title-small;
		margin-bottom: 0.25rem;
	}

	.plot {
		height: 16rem;
	}

	.error {
		@apply --m3-body-medium;
		color: var(--m3c-error);
	}

	.probe {
		display: none;
	}
</style>
