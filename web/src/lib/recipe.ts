// A draft model for the recipe builder. It doesn't match the database schema yet: each
// setpoint here is a curve over 24 hours, not a set of time windows with fixed values.

export interface Point {
	// Minutes after midnight, local time
	minute: number;
	value: number;
}

export interface Channel {
	// Sorted by time, with one point per minute at most. A value of 0 means off, as does
	// having no points.
	points: Point[];
	// Text typed into the value field that isn't a usable value
	invalid?: string;
}

export type ChannelKey = 'temperature' | 'white' | 'blue' | 'red' | 'farRed' | 'fan';

export interface ChannelType {
	label: string;
	// Empty for a value without one, such as pH
	unit: string;
	// The lowest value it can be set to, apart from 0 for off
	min: number;
	max: number;
	// What dragging and the arrow keys snap to. Typed values can be finer.
	step: number;
	// A reasonable value to start a new point at
	typical: number;
	// The values marked on its graph
	levels: number[];
	color: string;
}

const percent = {
	unit: '%',
	min: 0,
	max: 100,
	step: 1,
	typical: 50,
	levels: [0, 25, 50, 75, 100]
};

// Stands in for the actuator catalog. The ranges are placeholders. More setpoints, such as
// pH, will be added: give each an entry here, and list it in setpointGroups.
export const channelTypes: Record<ChannelKey, ChannelType> = {
	temperature: {
		label: 'Temperature',
		unit: '°C',
		min: 5,
		max: 40,
		step: 0.5,
		typical: 20,
		levels: [0, 10, 20, 30, 40],
		color: 'var(--m3c-primary)'
	},
	white: { label: 'White', ...percent, color: 'var(--light-white)' },
	blue: { label: 'Blue', ...percent, color: 'var(--light-blue)' },
	red: { label: 'Red', ...percent, color: 'var(--light-red)' },
	farRed: { label: 'Far red', ...percent, color: 'var(--light-far-red)' },
	fan: { label: 'Fan', ...percent, color: 'var(--m3c-primary)' }
};

export const lightKeys: ChannelKey[] = ['white', 'blue', 'red', 'farRed'];
// Setpoints a phase starts without
export const optionalKeys: ChannelKey[] = ['fan'];

// How a phase's setpoints are laid out. A group opens to its own setpoints.
export type SetpointGroup = { key: ChannelKey } | { label: string; keys: ChannelKey[] };
export const setpointGroups: SetpointGroup[] = [
	{ key: 'temperature' },
	{ label: 'Light', keys: lightKeys },
	{ key: 'fan' }
];

// A saved phase's setpoints: each one's curve over the day, empty for off
export type RecipeSetpoints = Partial<Record<ChannelKey, Point[]>>;

export interface Phase {
	id: number;
	// Text from the length field
	days: string;
	channels: Partial<Record<ChannelKey, Channel>>;
}

export function newPhase(id: number): Phase {
	const keys: ChannelKey[] = ['temperature', ...lightKeys];
	return {
		id,
		days: '14',
		channels: Object.fromEntries(keys.map((key) => [key, { points: [] }]))
	};
}

export const DAY_MINUTES = 1440;
export const LAST_MINUTE = DAY_MINUTES - 1;

export function formatTime(minute: number): string {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}

// "HH:MM" to minutes, or undefined if it isn't a time
export function parseTime(text: string): number | undefined {
	const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text);
	return match ? Number(match[1]) * 60 + Number(match[2]) : undefined;
}

export const isOff = (points: Point[]) => points.every((point) => point.value === 0);

// A number within the channel's range, 0 for off, or undefined
export function parseValue(text: string, type: ChannelType): number | undefined {
	if (!/^\s*-?(\d+\.?\d*|\.\d+)\s*$/.test(text)) return undefined;
	const value = Number(text);
	return value === 0 || (value >= type.min && value <= type.max) ? value : undefined;
}

export function formatAmount(value: number, type: ChannelType): string {
	if (value === 0) return 'Off';
	const space = type.unit === '' || type.unit === '%' ? '' : ' ';
	return `${value}${space}${type.unit}`;
}

// The value at a time of day. Points join with straight lines, including from the last
// point round to the first one the next day.
export function valueAt(points: Point[], minute: number): number | undefined {
	if (points.length === 0) return undefined;
	const next = points.findIndex((point) => point.minute > minute);
	const after = points[next === -1 ? 0 : next];
	const before = points[(next === -1 ? points.length : next) - 1] ?? points[points.length - 1];
	const span = (after.minute - before.minute + DAY_MINUTES) % DAY_MINUTES;
	if (span === 0) return before.value;
	const into = (minute - before.minute + DAY_MINUTES) % DAY_MINUTES;
	return before.value + ((after.value - before.value) * into) / span;
}

// The corners of the line across one day, from midnight to midnight
export function dayLine(points: Point[]): Point[] {
	const start = valueAt(points, 0);
	if (start === undefined) return [];
	return [{ minute: 0, value: start }, ...points, { minute: DAY_MINUTES, value: start }];
}

// Adds a point, replacing any at the same time and the one being edited
export function putPoint(points: Point[], point: Point, replacing?: number): Point[] {
	return [...points.filter((p) => p.minute !== point.minute && p.minute !== replacing), point].sort(
		(a, b) => a.minute - b.minute
	);
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

// Keeps a value in range. Temperature can't be set between off and its minimum, and a
// curve can't ramp to off, so only a lone point can be 0 there.
export function fitValue(value: number, lone: boolean, type: ChannelType): number {
	if (value >= type.min) return Math.min(value, type.max);
	return lone && value < type.min / 2 ? 0 : type.min;
}

// One step up or down, going straight between off and a temperature's minimum
export function stepValue(value: number, direction: -1 | 1, lone: boolean, type: ChannelType) {
	// Rounded so decimal steps don't pick up stray digits
	let next = Math.round((value + direction * type.step) * 100) / 100;
	if (direction > 0 && value === 0) next = Math.max(next, type.min);
	if (direction < 0 && value === type.min) next = 0;
	return fitValue(next, lone, type);
}

// Moves a point without letting it pass its neighbors
export function movePoint(
	points: Point[],
	index: number,
	minute: number,
	value: number,
	type: ChannelType
): { points: Point[]; point: Point } {
	const low = index > 0 ? points[index - 1].minute + 1 : 0;
	const high = index < points.length - 1 ? points[index + 1].minute - 1 : LAST_MINUTE;
	const point = {
		minute: clamp(minute, low, high),
		value: fitValue(value, points.length === 1, type)
	};
	return { points: points.with(index, point), point };
}

// A new point at a time and value, as from a tap on the graph
export function addPoint(points: Point[], at: Point, type: ChannelType): Point[] {
	// A temperature can't ramp up from off, so the first point sets it for the whole day
	if (type.min > 0 && isOff(points)) {
		const value = fitValue(at.value, true, type);
		return value === 0 ? [] : [{ minute: at.minute, value }];
	}
	return putPoint(points, { minute: at.minute, value: fitValue(at.value, false, type) });
}

// A channel after typing in its single all-day value. Blank or 0 turns it off.
export function typedValue(channel: Channel, text: string, type: ChannelType): Channel {
	if (text.trim() === '') return { points: [] };
	const value = parseValue(text, type);
	if (value === undefined) return { points: channel.points, invalid: text };
	return { points: value === 0 ? [] : [{ minute: channel.points[0]?.minute ?? 0, value }] };
}

// A curve with more than one point, in a few words
export function curveSummary(points: Point[], type: ChannelType): string {
	if (isOff(points)) return `Off, ${points.length} points`;
	const values = points.map((point) => point.value);
	const low = Math.min(...values);
	const high = Math.max(...values);
	const range = low === high ? formatAmount(low, type) : `${low} to ${formatAmount(high, type)}`;
	return `${range}, ${values.length} points`;
}
