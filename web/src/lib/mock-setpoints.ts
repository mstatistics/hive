import type { Point, RecipeSetpoints } from './recipe.ts';

// Made-up setpoint curves for the sample recipes

const point = (hour: number, value: number): Point => ({ minute: Math.round(hour * 60), value });

// Warm from 07:00 to 20:00, with hour-long ramps to and from the night temperature
const dayNight = (day: number, night: number) =>
	day === night
		? [point(0, day)]
		: [point(6, night), point(7, day), point(20, day), point(21, night)];

// On between two hours, with a half-hour dawn and dusk
const lit = (value: number, from: number, to: number) =>
	value === 0
		? []
		: [point(from - 0.5, 0), point(from, value), point(to, value), point(to + 0.5, 0)];

function phase(
	temperature: [day: number, night: number],
	light: [white: number, blue: number, red: number, farRed: number],
	hours: [from: number, to: number] = [6, 22],
	fan?: number
): RecipeSetpoints {
	const [white, blue, red, farRed] = light.map((value) => lit(value, ...hours));
	return {
		temperature: dayNight(...temperature),
		white,
		blue,
		red,
		farRed,
		...(fan === undefined ? {} : { fan: [point(0, fan)] })
	};
}

// By recipe ID, one entry per phase
export const sampleSetpoints = {
	r1: [
		phase([23, 19], [40, 30, 35, 0]),
		phase([25, 19], [60, 35, 55, 5], [5, 22], 30),
		phase([26, 18], [60, 30, 65, 10], [5, 22], 40)
	],
	r2: [
		phase([22, 19], [45, 25, 35, 0]),
		phase([23, 19], [55, 30, 50, 0], [6, 22], 30),
		phase([23, 19], [55, 30, 50, 0], [6, 22], 30)
	],
	r3: [
		phase([24, 20], [50, 40, 40, 0]),
		phase([25, 19], [65, 35, 60, 0], [6, 22], 35),
		phase([26, 18], [70, 25, 75, 15], [7, 19], 45),
		phase([24, 17], [70, 20, 80, 10], [7, 19], 50)
	],
	r4: [phase([20, 20], [40, 30, 30, 0], [6, 20]), phase([19, 19], [55, 35, 45, 0], [6, 20], 25)],
	r5: [phase([22, 20], [70, 45, 55, 0], [5, 23]), phase([21, 19], [85, 50, 70, 0], [5, 23], 35)],
	r6: [phase([22, 22], [0, 0, 0, 0]), phase([21, 21], [20, 70, 30, 0], [6, 22], 20)],
	r7: [
		phase([23, 20], [45, 30, 40, 0]),
		phase([25, 20], [55, 30, 50, 0], [6, 22], 40),
		phase([26, 20], [55, 30, 55, 0], [6, 22], 50)
	]
} satisfies Record<string, RecipeSetpoints[]>;
