import { recipes, trials, type Recipe } from './mock.ts';
import {
	channelTypes,
	newPhase,
	type ChannelKey,
	type Phase,
	type RecipeSetpoints
} from './recipe.ts';

const channelKeys = Object.keys(channelTypes) as ChannelKey[];

// A recipe's phases as the builder edits them
function toPhases(recipe: Recipe): Phase[] {
	return recipe.setpoints.map((setpoints, index) => {
		// The builder always has a new phase's setpoints, off if the recipe lacks them
		const phase = newPhase(index + 1);
		// The last phase has no length, so it keeps the default in case one is added after
		phase.days = String(recipe.phaseLengths[index] ?? phase.days);
		for (const key of channelKeys) {
			const points = setpoints[key];
			if (points) phase.channels[key] = { points: points.map((point) => ({ ...point })) };
		}
		return phase;
	});
}

// A recipe being written or changed. The website and the touchscreen share it.
export class RecipeDraft {
	// The saved recipe this is a draft of, once there is one
	id = $state<string>();
	name = $state('');
	owner = $state('');
	description = $state('');
	phases = $state<Phase[]>([newPhase(1)]);
	#nextId = 2;
	// What the draft looked like when it was last saved or loaded
	#saved = $state('');

	constructor(recipe?: Recipe) {
		if (recipe) this.#load(recipe);
		else this.#saved = this.#snapshot();
	}

	#load(recipe: Recipe) {
		this.id = recipe.id;
		this.name = recipe.name;
		this.owner = recipe.owner ?? '';
		this.description = recipe.description;
		this.phases = toPhases(recipe);
		this.#nextId = this.phases.length + 1;
		this.#saved = this.#snapshot();
	}

	// Everything that would change the saved recipe
	#snapshot(): string {
		return JSON.stringify([
			this.name.trim(),
			this.owner.trim(),
			this.description.trim(),
			this.phases.map((phase, index) => [
				this.isLast(index) ? '' : phase.days,
				channelKeys.map((key) => {
					const channel = phase.channels[key];
					return channel
						? [channel.invalid ?? null, channel.points.map((p) => [p.minute, p.value])]
						: null;
				})
			])
		]);
	}

	dirty = $derived.by(() => this.#snapshot() !== this.#saved);

	// Back to the saved recipe
	discard() {
		const recipe = recipes.find((item) => item.id === this.id);
		if (recipe) this.#load(recipe);
	}

	// A phase's length in whole days, or 0 if it isn't one
	length(phase: Phase): number {
		return /^[1-9]\d{0,3}$/.test(phase.days) ? Number(phase.days) : 0;
	}

	// The last phase has no length: it lasts until the trial is ended
	isLast = (index: number) => index === this.phases.length - 1;

	// Phases run back to back from day 0, when the trial starts
	dayRanges = $derived.by(() => {
		let start: number | undefined = 0;
		return this.phases.map((phase, index) => {
			if (this.isLast(index)) return start === undefined ? '' : `Day ${start} onward`;
			const days = this.length(phase);
			if (start === undefined || days === 0) {
				start = undefined;
				return '';
			}
			const range = days === 1 ? `Day ${start}` : `Days ${start}–${start + days - 1}`;
			start += days;
			return range;
		});
	});

	// The first thing stopping a save
	problem = $derived.by(() => {
		const name = this.name.trim();
		if (name === '') return 'Name the recipe to save it.';
		// Trials refer to their recipe by name here
		if (recipes.some((recipe) => recipe.id !== this.id && recipe.name === name)) {
			return 'Another recipe has this name.';
		}
		for (const [index, phase] of this.phases.entries()) {
			if (!this.isLast(index) && this.length(phase) === 0) return `Give phase ${index + 1} a length in whole days.`;
			if (Object.values(phase.channels).some((channel) => channel.invalid !== undefined)) {
				return `Fix the highlighted value in phase ${index + 1}.`;
			}
		}
		return '';
	});

	addPhase() {
		this.phases.push(newPhase(this.#nextId++));
	}

	removePhase(index: number) {
		this.phases.splice(index, 1);
	}

	// Phases are numbered by position, so moving one renumbers them
	movePhase(index: number, by: -1 | 1) {
		const target = index + by;
		[this.phases[index], this.phases[target]] = [this.phases[target], this.phases[index]];
	}

	addSetpoint(phase: Phase, key: ChannelKey) {
		phase.channels[key] = { points: [] };
	}

	removeSetpoint(phase: Phase, key: ChannelKey) {
		delete phase.channels[key];
	}

	// Keeps the recipe in the sample data, so changes last until a reload. Returns its ID.
	save(): string {
		const details = {
			name: this.name.trim(),
			description: this.description.trim(),
			owner: this.owner.trim() || undefined,
			phaseLengths: this.phases.slice(0, -1).map((phase) => this.length(phase)),
			setpoints: this.phases.map(
				(phase): RecipeSetpoints =>
					Object.fromEntries(
						channelKeys.flatMap((key) => {
							const channel = phase.channels[key];
							return channel ? [[key, channel.points.map((point) => ({ ...point }))]] : [];
						})
					)
			)
		};
		const recipe = recipes.find((item) => item.id === this.id);
		if (recipe) {
			// Its trials follow a new name
			const rename = (name: string) => (name === recipe.name ? details.name : name);
			for (const trial of trials) {
				trial.recipeName = rename(trial.recipeName);
				trial.pastRecipes = trial.pastRecipes?.map(rename);
			}
			Object.assign(recipe, details);
		} else {
			this.id = `new-${recipes.length + 1}`;
			recipes.push({ id: this.id, ...details });
		}
		this.#saved = this.#snapshot();
		return this.id!;
	}
}
