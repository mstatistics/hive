// Every measurement the app can show. Screens build their lists, graphs and readings from
// this, so a new sensor is mostly a new entry. Water temperature, pH, EC and dissolved
// oxygen (DO) are expected. The kiosk's layouts have room for those four.
export const metrics = [
	// Keys match the sensor names the daemon records. "short" is for tight spaces, and
	// "color" is its graph line where color says which measurement.
	{
		key: 'c_temp',
		label: 'Temperature',
		short: 'Temp',
		unit: '°C',
		digits: 1,
		color: '--series-2'
	},
	{ key: 'RH', label: 'RH', short: 'RH', unit: '%', digits: 0, color: '--series-1' },
	{ key: 'co2', label: 'CO₂', short: 'CO₂', unit: 'ppm', digits: 0, color: '--measure-co2' }
] as const;

export type Metric = (typeof metrics)[number];
export type MetricKey = Metric['key'];

// Some measurements, such as pH, have no unit
export function formatValue(metric: Metric, value: number): string {
	const unit: string = metric.unit;
	const space = unit === '' || unit === '%' || unit === '°C' ? '' : ' ';
	return `${value.toFixed(metric.digits)}${space}${unit}`;
}

export const axisTitle = (metric: Metric) => {
	const unit: string = metric.unit;
	return unit ? `${metric.label} (${unit})` : metric.label;
};
