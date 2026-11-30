import { createContext } from 'svelte';

// Clock times as the user prefers them, 12- or 24-hour. The touchscreen has a setting for
// it, and follows the browser's locale until one is chosen. The website still shows
// 24-hour times.

export function localeHour12(): boolean {
	return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 === true;
}

// Set by the root layout. Choosing is the one place to also tell the operating system,
// if that's added.
export const [getClock, setClock] = createContext<{
	readonly hour12: boolean;
	choose(hour12: boolean): void;
}>();

const pad = (n: number) => String(n).padStart(2, '0');

// Minutes after midnight, such as "2:30 PM" or "14:30"
export function formatClock(minute: number, hour12: boolean): string {
	const hour = Math.floor(minute / 60) % 24;
	const minutes = pad(minute % 60);
	if (!hour12) return `${pad(hour)}:${minutes}`;
	return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
}

// A whole hour, for a graph's time axis. 24 is midnight at the end of the day.
export function formatHourTick(hour: number, hour12: boolean): string {
	if (!hour12) return pad(hour);
	return `${hour % 12 || 12} ${hour % 24 < 12 ? 'AM' : 'PM'}`;
}
