import type { Recipe, Trial } from './mock.ts';

// Where a trial is in its recipe. The last phase has no length: it lasts until the user
// ends the trial, which a recipe never does by itself.

export const phaseCount = (recipe: Pick<Recipe, 'phaseLengths'>) => recipe.phaseLengths.length + 1;

export function recipeSummary(recipe: Recipe): string {
	const count = phaseCount(recipe);
	if (count === 1) return '1 phase';
	const from = recipe.phaseLengths.reduce((total, days) => total + days, 0);
	return `${count} phases, last from day ${from}`;
}

export interface PhasePosition {
	// Counted from 0
	index: number;
	count: number;
	// The trial day it began
	since: number;
	// Its length in this trial, or undefined for the last phase
	length?: number;
}

// A trial's length for a phase, with any days added to it
export const phaseLength = (trial: Trial, recipe: Recipe, index: number): number | undefined =>
	index < recipe.phaseLengths.length
		? recipe.phaseLengths[index] + (trial.extraDays?.[index] ?? 0)
		: undefined;

// Phases run back to back from the planting date, or from where the user last moved the
// trial to
export function phaseAt(trial: Trial, recipe: Recipe, day: number): PhasePosition {
	let index = Math.min(trial.anchor?.phase ?? 0, recipe.phaseLengths.length);
	let since = trial.anchor?.day ?? 0;
	let length = phaseLength(trial, recipe, index);
	while (length !== undefined && day >= since + length) {
		since += length;
		index++;
		length = phaseLength(trial, recipe, index);
	}
	return { index, count: phaseCount(recipe), since, length };
}

export function phaseLine(position: PhasePosition, day: number): string {
	const name = `Phase ${position.index + 1} of ${position.count}`;
	if (position.length === undefined) return `${name}, from day ${position.since}`;
	const into = Math.max(1, day - position.since + 1);
	return `${name}, day ${into} of ${position.length}`;
}
