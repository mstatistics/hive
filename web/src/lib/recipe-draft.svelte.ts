import { recipes } from './mock.ts';
import { newPhase, type ChannelKey, type Phase } from './recipe.ts';

// A recipe being written. The website and the touchscreen share it.
export class RecipeDraft {
	name = $state('');
	owner = $state('');
	description = $state('');
	phases = $state<Phase[]>([newPhase(1)]);
	#nextId = 2;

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
		if (this.name.trim() === '') return 'Name the recipe to save it.';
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

	// Only a summary is kept, for this visit, so it shows up in the list. The setpoints
	// themselves aren't saved until the schema can hold them.
	save() {
		recipes.push({
			id: `new-${recipes.length + 1}`,
			name: this.name.trim(),
			description: this.description.trim(),
			owner: this.owner.trim() || undefined,
			phaseLengths: this.phases.slice(0, -1).map((phase) => this.length(phase))
		});
	}
}
