import type { Trial } from './mock.ts';

const DAY_MS = 86_400_000;

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
const shortDateFormat = new Intl.DateTimeFormat('en-GB', {
	day: 'numeric',
	month: 'short',
	timeZone: 'UTC'
});

export const formatDate = (date: string) => dateFormat.format(new Date(date));
export const formatShortDate = (date: string) => shortDateFormat.format(new Date(date));

// UTC milliseconds at the start of a YYYY-MM-DD date
export const dateStart = (date: string) => Date.parse(`${date}T00:00:00Z`);

// Whole days since planting. Negative before the planting date.
export function dayNumber(trial: Trial, at: number): number {
	return Math.floor((at - dateStart(trial.startDate)) / DAY_MS);
}

export function formatAgo(from: number, now: number): string {
	const minutes = Math.max(0, Math.round((now - from) / 60_000));
	if (minutes < 60) return `${minutes} min ago`;
	const hours = Math.round(minutes / 60);
	if (hours < 48) return `${hours} h ago`;
	return `${Math.round(hours / 24)} days ago`;
}

export const isCurrent = (trial: Trial) => trial.status !== 'completed';
