import { MOCK_NOW, devices, trials, type Trial } from './mock.ts';
import { metrics, type MetricKey } from './metrics.ts';
import { dateStart } from './trials.ts';

const HOUR_MS = 3_600_000;

// Hourly values. Hours with missing data hold null, so charts can break the line.
export type Reading = { time: number } & Record<MetricKey, number | null>;

// Hours of missing data, to show how gaps look
const outages: Record<string, [string, string]> = {
	t1: ['2026-10-25T06:00:00Z', '2026-10-26T04:00:00Z'],
	t3: ['2026-11-08T00:00:00Z', '2026-11-09T12:00:00Z']
};

// Trials created in the UI aren't in this set, so they have no readings
const sampled = new Set(trials.map((trial) => trial.id));
const cache = new Map<string, Reading[]>();

// Small repeatable pseudo-random generator, so the server and browser agree
function random(seed: number) {
	return () => {
		seed = (seed * 48271) % 2147483647;
		return seed / 2147483647;
	};
}

function generate(trial: Trial): Reading[] {
	const next = random(Number(trial.id.slice(1)) * 7919 + 17);
	const device = devices.find((d) => d.id === trial.deviceId)!;

	// Hourly, from the first full hour after the start
	const start = Math.ceil(Date.parse(trial.startedAt) / HOUR_MS) * HOUR_MS;
	let end = trial.endDate ? dateStart(trial.endDate) + 23 * HOUR_MS : MOCK_NOW.getTime();
	if (!trial.endDate && device.status === 'offline') end = Date.parse(device.lastSeen);
	// A trial ended today has nothing past now
	end = Math.min(end, MOCK_NOW.getTime());

	const base = { c_temp: 20 + next() * 4, RH: 50 + next() * 15, co2: 700 + next() * 200 };
	const outage = outages[trial.id]?.map((time) => Date.parse(time));
	const readings: Reading[] = [];
	let drift = 0;

	for (let time = start; time <= end; time += HOUR_MS) {
		if (outage && time >= outage[0] && time < outage[1]) {
			readings.push({ time, c_temp: null, RH: null, co2: null });
			continue;
		}
		// Daily cycle that peaks mid-afternoon, plus a slow wander
		const wave = Math.sin(((new Date(time).getUTCHours() - 9) / 24) * 2 * Math.PI);
		drift = drift * 0.97 + (next() - 0.5) * 0.3;
		readings.push({
			time,
			c_temp: base.c_temp + wave * 2.5 + drift + (next() - 0.5) * 0.4,
			RH: base.RH - wave * 6 - drift * 2 + (next() - 0.5) * 1.5,
			co2: base.co2 - wave * 90 + drift * 20 + (next() - 0.5) * 30
		});
	}
	return readings;
}

export function readingsFor(trial: Trial): Reading[] {
	if (!sampled.has(trial.id)) return [];
	let readings = cache.get(trial.id);
	if (!readings) {
		readings = generate(trial);
		cache.set(trial.id, readings);
	}
	return readings;
}

export function latestReading(trial: Trial): Reading | undefined {
	return readingsFor(trial).findLast((reading) =>
		metrics.some((metric) => reading[metric.key] !== null)
	);
}
