import { MOCK_NOW, devices, type Trial } from './mock.ts';
import { latestReading } from './mock-readings.ts';
import { formatValue, metrics } from './metrics.ts';
import { dayStat } from './trials.ts';

// A running trial's day and latest readings. Everything showing them uses this, so they
// always agree.
export function conditionStats(trial: Trial) {
	const day = dayStat(trial, MOCK_NOW.getTime());
	const reading = latestReading(trial);
	if (!reading) return [day];
	const stale = devices.find((d) => d.id === trial.deviceId)!.status === 'offline';
	return [
		day,
		...metrics.map((metric) => {
			const value = reading[metric.key];
			return {
				label: metric.label,
				value: value === null ? '–' : formatValue(metric, value),
				stale
			};
		})
	];
}
