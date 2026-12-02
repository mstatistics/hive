import { MOCK_NOW, recipes, trials, type Experiment, type Recipe, type Trial } from './mock.ts';
import { phaseAt } from './recipe-schedule.ts';
import type { NewTrialForm } from './trial-form.svelte.ts';
import { dayNumber } from './trials.ts';

// Changing what a device is doing. This edits the sample data in the browser, so changes
// last until a reload. Each one is noted in the trial's history, which its graph marks.

// Bumped by every change, so screens already showing the data can draw it again
export const changes = $state({ count: 0 });

// What the device was told to do after its last trial ended with nothing following
export type AfterEnd = 'keep' | 'off';
export const idle = $state<{ after?: AfterEnd; lastTrialId?: string }>({});

const today = () => MOCK_NOW.toISOString().slice(0, 10);
export const trialDay = (trial: Trial) => dayNumber(trial, MOCK_NOW.getTime());
export const recipeOf = (trial: Trial): Recipe | undefined =>
	recipes.find((recipe) => recipe.name === trial.recipeName);

function record(trial: Trial, label: string) {
	(trial.history ??= []).push({ at: MOCK_NOW.toISOString(), label });
}

function finish(trial: Trial) {
	trial.status = 'completed';
	trial.endDate = today();
	record(trial, 'Ended');
}

export function endTrial(trial: Trial, after: AfterEnd) {
	finish(trial);
	idle.after = after;
	idle.lastTrialId = trial.id;
	changes.count++;
}

let created = 0;

// Starts a trial, first ending the one the device is running, if there is one
export function startTrial(
	form: NewTrialForm,
	experiment: Pick<Experiment, 'id' | 'name'>,
	replacing?: Trial
): Trial {
	if (replacing) finish(replacing);
	const trial = form.build(experiment, `new-${++created}`);
	trials.push(trial);
	idle.after = undefined;
	changes.count++;
	return trial;
}

// The trial carries on with another recipe, starting today at the chosen phase
export function changeRecipe(trial: Trial, recipeName: string, phase: number) {
	trial.pastRecipes = [...(trial.pastRecipes ?? []), trial.recipeName];
	trial.recipeName = recipeName;
	trial.anchor = { phase, day: Math.max(0, trialDay(trial)) };
	trial.extraDays = undefined;
	record(trial, 'Recipe changed');
	changes.count++;
}

export function moveToPhase(trial: Trial, phase: number) {
	trial.anchor = { phase, day: Math.max(0, trialDay(trial)) };
	trial.extraDays = undefined;
	record(trial, `Phase ${phase + 1}`);
	changes.count++;
}

// Makes the current phase longer or shorter in this trial only
export function setPhaseDays(trial: Trial, days: number) {
	const recipe = recipeOf(trial)!;
	const { index } = phaseAt(trial, recipe, trialDay(trial));
	trial.extraDays = { ...trial.extraDays, [index]: days - recipe.phaseLengths[index] };
	record(trial, `Phase ${index + 1}, ${days} days`);
	changes.count++;
}

export function editTrial(trial: Trial, name: string, recipeName = trial.recipeName) {
	trial.name = name;
	trial.recipeName = recipeName;
	changes.count++;
}

// A name for an experiment's next trial, following on from its latest, or blank for its
// first
export function suggestedName(all: Trial[], experimentId: string): string {
	const latest = all
		.filter((trial) => trial.experimentId === experimentId)
		.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
	return latest ? nextName(latest.name) : '';
}

// "Basil Batch 7" is followed by "Basil Batch 8"
export function nextName(name: string): string {
	const numbered = /^(.*?)(\d+)$/.exec(name);
	return numbered ? `${numbered[1]}${Number(numbered[2]) + 1}` : `${name} 2`;
}
