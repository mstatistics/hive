<script lang="ts">
	import { Button, TextFieldOutlined } from 'm3-svelte';
	import FormDialog from '#lib/components/FormDialog.svelte';
	import {
		DAY_MINUTES,
		LAST_MINUTE,
		dayLine,
		formatAmount,
		formatTime,
		isOff,
		parseTime,
		parseValue,
		putPoint,
		type Channel,
		type ChannelType,
		type Point
	} from '#lib/recipe.ts';

	// Edits one setpoint's curve over 24 hours. Points are real buttons laid over the
	// drawing, so they can be dragged by touch and moved with the keyboard.
	let {
		type,
		channel = $bindable(),
		references = []
	}: {
		type: ChannelType;
		channel: Channel;
		// Other curves with the same unit, drawn faintly for comparison
		references?: { type: ChannelType; points: Point[] }[];
	} = $props();

	const HEIGHT = 220;
	const TOP = 12;
	const BOTTOM = 28;
	const LEFT = 36;
	const RIGHT = 14;
	const TIME_STEP = 15;
	// Pointer travel, in pixels, before a press counts as a drag
	const SLOP = 6;
	// Width of the value under each point, and the least it's squeezed to when there are many
	const LABEL_WIDTH = 50;
	const MIN_LABEL_WIDTH = 42;

	let width = $state(600);
	let plot = $state<HTMLDivElement>();
	let selected = $state<number>();

	// With nothing set, there's still one point: off all day
	const points = $derived(
		channel.points.length > 0 ? channel.points : [{ minute: 0, value: 0 }]
	);

	const plotWidth = $derived(Math.max(1, width - LEFT - RIGHT));
	const plotHeight = HEIGHT - TOP - BOTTOM;
	const x = (minute: number) => LEFT + (minute / DAY_MINUTES) * plotWidth;
	// The axis starts at 0, which is off
	const y = (value: number) => TOP + (1 - value / type.max) * plotHeight;

	// Fewer time labels when narrow
	const hours = $derived(width < 420 ? [0, 6, 12, 18, 24] : [0, 3, 6, 9, 12, 15, 18, 21, 24]);
	const levels = $derived(type.unit === '%' ? [0, 25, 50, 75, 100] : [0, 10, 20, 30, 40]);

	const path = (points: Point[]) =>
		dayLine(points)
			.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.minute)},${y(p.value)}`)
			.join(' ');

	const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
	const snap = (n: number, step: number) => Math.round(n / step) * step;

	// Values stay on one line under their points. Close ones sit side by side. If there are
	// too many to fit, the line scrolls sideways.
	const labelWidth = $derived(clamp(width / points.length, MIN_LABEL_WIDTH, LABEL_WIDTH));
	const labels = $derived.by(() => {
		const room = Math.max(width, points.length * labelWidth);
		// Push right off the one before, then back left from the end
		let edge = 0;
		const lefts = points.map((point) => {
			const left = Math.max(x(point.minute) - labelWidth / 2, edge);
			edge = left + labelWidth;
			return left;
		});
		edge = room;
		for (let i = lefts.length - 1; i >= 0; i--) {
			lefts[i] = Math.min(lefts[i], edge - labelWidth);
			edge = lefts[i];
		}
		return points.map((point, i) => ({ point, left: lefts[i] }));
	});

	// When the line of values scrolls, keeps the selected one in view
	let values = $state<HTMLUListElement>();
	$effect(() => {
		const index = points.findIndex((point) => point.minute === selected);
		if (!values || index === -1) return;
		const { left } = labels[index];
		if (left < values.scrollLeft) values.scrollLeft = left;
		else if (left + labelWidth > values.scrollLeft + values.clientWidth) {
			values.scrollLeft = left + labelWidth - values.clientWidth;
		}
	});

	function set(points: Point[]) {
		channel = { points };
	}

	// The time and value under the pointer, snapped to the grid
	function at(event: PointerEvent): Point {
		const box = plot!.getBoundingClientRect();
		const minute = ((event.clientX - box.left - LEFT) / plotWidth) * DAY_MINUTES;
		const value = (1 - (event.clientY - box.top - TOP) / plotHeight) * type.max;
		return {
			minute: clamp(snap(minute, TIME_STEP), 0, 24 * 60 - TIME_STEP),
			value: clamp(snap(value, type.step), 0, type.max)
		};
	}

	// Keeps a value in range. Temperature can't be set between off and its minimum, and a
	// curve can't ramp to off, so only a lone point can be 0 there.
	function fit(value: number, lone: boolean): number {
		if (value >= type.min) return Math.min(value, type.max);
		return lone && value < type.min / 2 ? 0 : type.min;
	}

	// Moves a point without letting it pass its neighbors
	function move(index: number, minute: number, value: number) {
		const low = index > 0 ? points[index - 1].minute + 1 : 0;
		const high = index < points.length - 1 ? points[index + 1].minute - 1 : LAST_MINUTE;
		const point = { minute: clamp(minute, low, high), value: fit(value, points.length === 1) };
		selected = point.minute;
		set(points.with(index, point));
	}

	// A tap on empty space adds a point. A swipe scrolls the page instead.
	let press: { x: number; y: number } | undefined;

	function plotDown(event: PointerEvent) {
		press = event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined;
	}

	function plotUp(event: PointerEvent) {
		if (!press || Math.hypot(event.clientX - press.x, event.clientY - press.y) > SLOP) return;
		press = undefined;
		const tapped = at(event);
		selected = tapped.minute;
		if (points.some((p) => p.minute === tapped.minute)) return;
		// A temperature can't ramp up from off, so the first tap sets it for the whole day
		if (type.min > 0 && isOff(points)) {
			const value = fit(tapped.value, true);
			set(value === 0 ? [] : [{ minute: tapped.minute, value }]);
		} else {
			set(putPoint(points, { minute: tapped.minute, value: fit(tapped.value, false) }));
		}
	}

	let drag: { x: number; y: number; start: Point; timeMoved: boolean; valueMoved: boolean };

	function pointDown(event: PointerEvent, point: Point) {
		event.stopPropagation();
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		selected = point.minute;
		drag = {
			x: event.clientX,
			y: event.clientY,
			start: { ...point },
			timeMoved: false,
			valueMoved: false
		};
	}

	function pointMove(event: PointerEvent, index: number) {
		if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) return;
		// Each direction starts separately, so changing a value keeps an exact typed time
		drag.timeMoved ||= Math.abs(event.clientX - drag.x) > SLOP;
		drag.valueMoved ||= Math.abs(event.clientY - drag.y) > SLOP;
		if (!drag.timeMoved && !drag.valueMoved) return;
		const target = at(event);
		move(
			index,
			drag.timeMoved ? target.minute : drag.start.minute,
			drag.valueMoved ? target.value : drag.start.value
		);
	}

	function pointKey(event: KeyboardEvent, index: number) {
		const point = points[index];
		const arrows: Record<string, [number, number]> = {
			ArrowLeft: [-TIME_STEP, 0],
			ArrowRight: [TIME_STEP, 0],
			ArrowUp: [0, type.step],
			ArrowDown: [0, -type.step]
		};
		if (event.key in arrows) {
			const [minutes, amount] = arrows[event.key];
			let value = point.value + amount;
			// Steps straight between off and a temperature's minimum
			if (amount > 0 && point.value === 0) value = Math.max(value, type.min);
			if (amount < 0 && point.value === type.min) value = 0;
			move(index, point.minute + minutes, value);
		} else if (event.key === 'Delete' || event.key === 'Backspace') {
			set(points.toSpliced(index, 1));
		} else if (event.key === 'Enter') {
			openDialog(point);
		} else return;
		event.preventDefault();
	}

	// Exact entry for a point, opened from the value under it
	let dialogOpen = $state(false);
	let editing = $state<number>();
	let timeText = $state('');
	let valueText = $state('');
	const entryTime = $derived(parseTime(timeText));
	const entryValue = $derived.by(() => {
		const value = parseValue(valueText, type);
		// Only a lone temperature point can be off
		if (value === 0 && type.min > 0 && points.length > 1) return undefined;
		return value;
	});
	const replaces = $derived(entryTime !== editing && points.some((p) => p.minute === entryTime));

	function openDialog(point: Point) {
		editing = point.minute;
		selected = point.minute;
		timeText = formatTime(point.minute);
		valueText = String(point.value);
		dialogOpen = true;
	}

	function saveEntry() {
		set(putPoint(points, { minute: entryTime!, value: entryValue! }, editing));
		selected = entryTime;
	}

	function removeEditing() {
		set(points.filter((p) => p.minute !== editing));
		dialogOpen = false;
	}
</script>

<div class="editor">
	<div
		class="plot"
		role="presentation"
		style:height="{HEIGHT}px"
		bind:this={plot}
		bind:clientWidth={width}
		onpointerdown={plotDown}
		onpointerup={plotUp}
		onpointercancel={() => (press = undefined)}
	>
		<svg {width} height={HEIGHT} aria-hidden="true">
			{#each levels as level (level)}
				<line class="grid" x1={LEFT} x2={LEFT + plotWidth} y1={y(level)} y2={y(level)} />
				<text x={LEFT - 6} y={y(level)} text-anchor="end" dominant-baseline="middle">{level}</text>
			{/each}
			{#each hours as hour (hour)}
				<line class="grid" x1={x(hour * 60)} x2={x(hour * 60)} y1={TOP} y2={TOP + plotHeight} />
				<text x={x(hour * 60)} y={HEIGHT - 8} text-anchor="middle">
					{String(hour).padStart(2, '0')}
				</text>
			{/each}
			{#each references.filter((r) => !isOff(r.points)) as reference (reference.type.label)}
				<path class="reference" d={path(reference.points)} stroke={reference.type.color} />
			{/each}
			<path class="curve" d={path(points)} stroke={type.color} />
		</svg>

		{#each points as point, index (index)}
			<button
				type="button"
				class="point"
				class:selected={selected === point.minute}
				style:left="{x(point.minute)}px"
				style:top="{y(point.value)}px"
				style:--point-color={type.color}
				aria-label="{type.label} point, {formatTime(point.minute)}, {formatAmount(
					point.value,
					type
				)}. Arrow keys move it, Enter edits, Delete removes."
				onpointerdown={(event) => pointDown(event, point)}
				onpointermove={(event) => pointMove(event, index)}
				onpointerup={(event) => event.stopPropagation()}
				onfocus={() => (selected = point.minute)}
				onkeydown={(event) => pointKey(event, index)}
			></button>
		{/each}
	</div>

	<ul class="values" aria-label="{type.label} points" bind:this={values}>
		{#each labels as { point, left } (point.minute)}
			<li style:left="{left}px" style:width="{labelWidth}px">
				<button
					type="button"
					class="m3-layer"
					class:selected={selected === point.minute}
					title="Edit this point"
					onclick={() => openDialog(point)}
				>
					<span class="time">{formatTime(point.minute)}</span>
					<span>{formatAmount(point.value, type)}</span>
				</button>
			</li>
		{/each}
	</ul>

	{#if references.some((reference) => !isOff(reference.points))}
		<p class="legend">
			Faint lines:
			{#each references.filter((r) => !isOff(r.points)) as reference (reference.type.label)}
				<span class="key">
					<span class="swatch" style:background={reference.type.color}></span>
					{reference.type.label}
				</span>
			{/each}
		</p>
	{/if}
</div>

<FormDialog
	bind:open={dialogOpen}
	headline="Edit point"
	confirmLabel="Save"
	canSubmit={entryTime !== undefined && entryValue !== undefined}
	onsubmit={saveEntry}
>
	{#snippet children(submit)}
		<TextFieldOutlined label="Time" type="time" required bind:value={timeText} enter={submit} />
		<TextFieldOutlined
			label="{type.label} ({type.unit}, {type.min > 0 ? `0 for off, or ${type.min}` : type.min} to {type.max})"
			inputmode="decimal"
			required
			error={valueText !== '' && entryValue === undefined}
			bind:value={valueText}
			enter={submit}
		/>
		{#if replaces}
			<p class="replaces">This replaces the point already at {timeText}.</p>
		{/if}
		{#if channel.points.length > 0}
			<div class="remove">
				<Button variant="text" onclick={removeEditing}>Remove point</Button>
			</div>
		{/if}
	{/snippet}
</FormDialog>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.plot {
		position: relative;
		/* Vertical swipes still scroll the page */
		touch-action: pan-y;
		user-select: none;
		cursor: crosshair;
	}

	svg {
		display: block;
		overflow: visible;
	}

	text {
		@apply --m3-label-small;
		fill: var(--m3c-on-surface-variant);
	}

	.grid {
		stroke: var(--m3c-outline-variant);
		stroke-width: 1;
		opacity: 0.6;
	}

	.curve,
	.reference {
		fill: none;
		stroke-width: 2.5;
		stroke-linejoin: round;
	}

	.reference {
		stroke-width: 1.5;
		stroke-dasharray: 4 4;
		opacity: 0.55;
	}

	/* A 44px touch target around a small dot */
	.point {
		position: absolute;
		width: 44px;
		height: 44px;
		margin: -22px 0 0 -22px;
		padding: 0;
		border: none;
		background: transparent;
		border-radius: 50%;
		touch-action: none;
		cursor: grab;
	}

	.point::after {
		content: '';
		position: absolute;
		inset: 15px;
		border-radius: 50%;
		background: var(--point-color);
		box-shadow: 0 0 0 2px var(--m3c-surface);
	}

	.point.selected::after {
		inset: 12px;
		box-shadow:
			0 0 0 2px var(--m3c-surface),
			0 0 0 4px var(--point-color);
	}

	.point:active {
		cursor: grabbing;
	}

	.point:focus-visible {
		outline: 3px solid var(--m3c-secondary);
	}

	.legend,
	.replaces {
		@apply --m3-body-small;
		margin: 0;
		color: var(--m3c-on-surface-variant);
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
	}

	.key {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
	}

	.swatch {
		width: 0.75rem;
		height: 0.1875rem;
	}

	/* The value under each point */
	.values {
		position: relative;
		height: 2.75rem;
		overflow: auto hidden;
		/* Tucked up under the time axis */
		margin: -0.25rem 0 0;
		padding: 0;
		list-style: none;
	}

	.values li {
		position: absolute;
		top: 0;
	}

	.values button {
		@apply --m3-label-medium;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 2.5rem;
		padding: 0;
		border: none;
		border-radius: var(--m3-shape-small);
		background: transparent;
		color: var(--m3c-on-surface);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		cursor: pointer;
	}

	/* Inside the button, so the scrolling line doesn't clip it */
	.values button:focus-visible {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: -3px;
	}

	.values button.selected {
		background: var(--m3c-secondary-container);
		color: var(--m3c-on-secondary-container);
	}

	.time {
		color: var(--m3c-on-surface-variant);
	}

	.remove {
		display: flex;
		/* Offsets the button padding so its text lines up with the fields */
		margin-left: -1rem;
	}
</style>
