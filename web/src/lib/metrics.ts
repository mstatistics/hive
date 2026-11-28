// Keys match the sensor names the daemon records
export const metrics = [
	{ key: 'c_temp', label: 'Temperature', unit: '°C', digits: 1 },
	{ key: 'RH', label: 'Humidity', unit: '%', digits: 0 },
	{ key: 'co2', label: 'CO₂', unit: 'ppm', digits: 0 }
] as const;

export type Metric = (typeof metrics)[number];
export type MetricKey = Metric['key'];

export function formatValue(metric: Metric, value: number): string {
	const space = metric.unit === 'ppm' ? ' ' : '';
	return `${value.toFixed(metric.digits)}${space}${metric.unit}`;
}
