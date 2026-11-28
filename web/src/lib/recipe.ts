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
	unit: '°C' | '%';
	// The lowest value it can be set to, apart from 0 for off
	min: number;
	max: number;
	// What dragging and the arrow keys snap to. Typed values can be finer.
	step: number;
	color: string;
}

const percent = { unit: '%', min: 0, max: 100, step: 1 } as const;

// Stands in for the actuator catalog. The ranges are placeholders.
export const channelTypes: Record<ChannelKey, ChannelType> = {
	temperature: {
		label: 'Temperature',
		unit: '°C',
		min: 5,
		max: 40,
		step: 0.5,
		color: 'var(--m3c-primary)'
	},
	white: { label: 'White', ...percent, color: 'var(--light-white)' },
	blue: { label: 'Blue', ...percent, color: 'var(--light-blue)' },
	red: { label: 'Red', ...percent, color: 'var(--light-red)' },
	farRed: { label: 'Far red', ...percent, color: 'var(--light-far-red)' },
	fan: { label: 'Fan', ...percent, color: 'var(--m3c-primary)' }
};

export const lightKeys: ChannelKey[] = ['white', 'blue', 'red', 'farRed'];
// Setpoints a phase can have added to it. pH will join these.
export const optionalKeys: ChannelKey[] = ['fan'];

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
	return `${value}${type.unit === '%' ? '%' : ' °C'}`;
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
