import { MOCK_NOW, type Trial } from './mock.ts';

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

// UTC milliseconds at the start of the day the trial was started, which is day 0
export const dayZero = (trial: Trial) => dateStart(trial.startedAt.slice(0, 10));

// Whole days since the day the trial was started
export function dayNumber(trial: Trial, at: number): number {
	return Math.floor((at - dayZero(trial)) / DAY_MS);
}

export function formatAgo(from: number, now: number): string {
	const minutes = Math.max(0, Math.round((now - from) / 60_000));
	if (minutes < 60) return `${minutes} min ago`;
	const hours = Math.round(minutes / 60);
	if (hours < 48) return `${hours} h ago`;
	return `${Math.round(hours / 24)} days ago`;
}

export const isCurrent = (trial: Trial) => trial.status !== 'completed';

export function dayStat(trial: Trial, at: number) {
	return { label: 'Day', value: String(dayNumber(trial, at)) };
}

// Timestamps are stored in UTC and shown in the viewer's time zone
const localDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const localDateWithYear = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });
const localTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

// A date with its time underneath. The year only shows when it isn't this one.
export function timeStat(label: string, time: number | undefined) {
	if (time === undefined) return { label, value: '–' };
	const thisYear = new Date(time).getFullYear() === MOCK_NOW.getFullYear();
	return {
		label,
		value: (thisYear ? localDate : localDateWithYear).format(time),
		detail: localTime.format(time)
	};
}
