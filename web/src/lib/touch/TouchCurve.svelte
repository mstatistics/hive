<script lang="ts">
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import iconDelete from '@ktibow/iconset-material-symbols/delete';
	import iconPrevious from '@ktibow/iconset-material-symbols/chevron-left';
	import iconNext from '@ktibow/iconset-material-symbols/chevron-right';
	import DayCurveEditor from '#lib/components/DayCurveEditor.svelte';
	import {
		DAY_MINUTES,
		addPoint,
		formatTime,
		isOff,
		movePoint,
		parseTime,
		parseValue,
		putPoint,
		stepValue,
		valueAt,
		type Channel,
		type ChannelType,
		type Point
	} from '#lib/recipe.ts';
	import { formatClock, formatHourTick, getClock } from '#lib/time-format.ts';
	import PickerField from './PickerField.svelte';
	import Stepper from './Stepper.svelte';
	import TimePicker from './TimePicker.svelte';
	import TouchButton from './TouchButton.svelte';
	import TouchField from './TouchField.svelte';

	// A setpoint over 24 hours. Points can be tapped and dragged on the graph, or picked
	// and adjusted with the buttons under it.
	let {
		type,
		channel = $bindable(),
		references
	}: {
		type: ChannelType;
		channel: Channel;
		references?: { type: ChannelType; points: Point[] }[];
	} = $props();

	const TIME_STEP = 15;
	const clock = getClock();
	const hour12 = $derived(clock.hour12);
	let pickingTime = $state(false);

	// With nothing set, there's still one point: off all day
	const points = $derived(
		channel.points.length > 0 ? channel.points : [{ minute: 0, value: 0 }]
	);
	let selected = $state<number>();
	const index = $derived(
		Math.max(
			0,
			points.findIndex((point) => point.minute === selected)
		)
	);
	const point = $derived(points[index]);

	// The point shown in the fields is the one marked on the graph
	$effect(() => {
		if (selected !== point.minute) selected = point.minute;
	});

	function set(next: Point[], select: number | undefined) {
		channel = { points: next };
		selected = select;
	}

	const pick = (by: number) => (selected = points[index + by].minute);

	// Halfway to the next point, following the line that's there
	const added = $derived.by((): Point | undefined => {
		if (channel.points.length === 0 || (type.min > 0 && isOff(channel.points))) {
			return { minute: DAY_MINUTES / 2, value: type.typical };
		}
		const next = points[(index + 1) % points.length];
		const gap = (next.minute - point.minute + DAY_MINUTES) % DAY_MINUTES || DAY_MINUTES;
		const minute =
			(Math.round((point.minute + gap / 2) / TIME_STEP) * TIME_STEP) % DAY_MINUTES;
		if (points.some((other) => other.minute === minute)) return undefined;
		const value = Math.round(valueAt(points, minute)! / type.step) * type.step;
		return { minute, value };
	});

	function add() {
		set(addPoint(channel.points, added!, type), added!.minute);
	}

	function remove() {
		const rest = points.toSpliced(index, 1);
		set(rest, rest[Math.min(index, rest.length - 1)]?.minute);
	}

	function stepTime(direction: -1 | 1) {
		const moved = movePoint(
			points,
			index,
			point.minute + direction * TIME_STEP,
			point.value,
			type
		);
		set(moved.points, moved.point.minute);
	}

	function stepAmount(direction: -1 | 1) {
		typedAmount = undefined;
		const value = stepValue(point.value, direction, points.length === 1, type);
		set(points.with(index, { minute: point.minute, value }), point.minute);
	}

	// A typed time can pass other points, and replaces one at the same time
	function enterTime(text: string) {
		const minute = parseTime(text);
		if (minute === undefined) return;
		set(putPoint(points, { minute, value: point.value }, point.minute), minute);
	}

	let typedAmount = $state<string>();
	const amount = $derived(typedAmount ?? String(point.value));
	let amountWrong = $state(false);

	function enterAmount(text: string) {
		typedAmount = text;
		const value = parseValue(text, type);
		// Only a lone temperature point can be off
		amountWrong = value === undefined || (value === 0 && type.min > 0 && points.length > 1);
		if (!amountWrong) {
			set(points.with(index, { minute: point.minute, value: value! }), point.minute);
		}
	}

	function leaveAmount() {
		typedAmount = undefined;
		amountWrong = false;
	}
</script>

<div class="graph">
	<DayCurveEditor
		{type}
		bind:channel
		bind:selected
		{references}
		height={196}
		controls={false}
		clock={(minute) => formatClock(minute, hour12)}
		hourLabel={(hour) => formatHourTick(hour, hour12)}
	/>
</div>

<div class="points">
	<TouchButton
		icon={iconPrevious}
		label="Previous point"
		disabled={index === 0}
		onclick={() => pick(-1)}
	/>
	<span aria-live="polite">Point {index + 1} of {points.length}</span>
	<TouchButton
		icon={iconNext}
		label="Next point"
		disabled={index === points.length - 1}
		onclick={() => pick(1)}
	/>
	<TouchButton icon={iconAdd} disabled={!added} onclick={add}>Add</TouchButton>
	<TouchButton icon={iconDelete} disabled={channel.points.length === 0} onclick={remove}>
		Remove
	</TouchButton>
</div>

<div class="values">
	<Stepper name="time" onstep={stepTime}>
		<PickerField
			compact
			label="Time"
			value={formatClock(point.minute, hour12)}
			onclick={() => (pickingTime = true)}
		/>
	</Stepper>
	<div onfocusout={leaveAmount}>
		<Stepper name="value" onstep={stepAmount}>
			<TouchField
				compact
				label="{type.unit || 'Value'}, 0 is off"
				inputmode="decimal"
				error={amountWrong}
				bind:value={() => amount, enterAmount}
			/>
		</Stepper>
	</div>
</div>

<TimePicker
	bind:open={pickingTime}
	title="Time of this point"
	value={formatTime(point.minute)}
	onchange={enterTime}
/>

<style>
	.graph {
		flex: 1;
		min-height: 0;
		overflow: clip;
		/* Large enough to drag with a finger */
		--point-target: 64px;
	}

	.points,
	.values {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.5rem;
	}

	.points span {
		@apply --m3-title-medium;
		flex: 1;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	.values {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}
</style>
