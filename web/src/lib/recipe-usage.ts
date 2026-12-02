import { MOCK_NOW, trials, type Recipe, type Trial } from './mock.ts';
import { trialsInScope } from './scope.ts';
import { dateStart, dayNumber, isCurrent } from './trials.ts';

// The trials that run a recipe, or ran it before changing to another: current ones first,
// then the newest
export function recipeUses(recipe: Recipe, kiosk: boolean): Trial[] {
	const using = (trial: Trial) => trial.recipeName === recipe.name;
	const running = (trial: Trial) => using(trial) && isCurrent(trial);
	return trialsInScope(trials, kiosk)
		.filter((trial) => using(trial) || trial.pastRecipes?.includes(recipe.name))
		.sort(
			(a, b) => Number(running(b)) - Number(running(a)) || b.startedAt.localeCompare(a.startedAt)
		);
}

// How a trial stands with a recipe, in a few words
export function useStatus(trial: Trial, recipe: Recipe): { text: string; attention: boolean } {
	if (trial.recipeName !== recipe.name) {
		return { text: `Changed to ${trial.recipeName}`, attention: false };
	}
	if (!isCurrent(trial)) {
		const days = dayNumber(trial, dateStart(trial.endDate!));
		return { text: `Completed, ${days} days`, attention: false };
	}
	const day = Math.max(0, dayNumber(trial, MOCK_NOW.getTime()));
	const paused = trial.status === 'paused';
	return { text: `${paused ? 'Paused' : 'Running'}, day ${day}`, attention: paused };
}

// The unfinished trials on a recipe now, which changing it would affect
export const runningUses = (recipe: Recipe, kiosk: boolean) =>
	recipeUses(recipe, kiosk).filter(
		(trial) => trial.recipeName === recipe.name && isCurrent(trial)
	);
