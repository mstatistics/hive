<script lang="ts">
	import { untrack } from 'svelte';
	import { nextName, startTrial, suggestedName, trialDay } from '#lib/lifecycle.svelte.ts';
	import { recipes, thisDevice, trials, type Trial } from '#lib/mock.ts';
	import { experimentsInScope, trialsInScope } from '#lib/scope.ts';
	import { NewTrialForm, runningOn } from '#lib/trial-form.svelte.ts';
	import ChoicePicker from './ChoicePicker.svelte';
	import FullScreen from './FullScreen.svelte';
	import PickerField from './PickerField.svelte';
	import TouchField from './TouchField.svelte';

	// Starts a trial on this device, ending the one it's running. It's filled in from that
	// trial, or the last one, so starting the next takes a few taps.
	let {
		open = $bindable(false),
		experimentId,
		recipeName,
		previous,
		onstarted
	}: {
		open?: boolean;
		// The experiment it's being added to, if that's already known
		experimentId?: string;
		// The recipe it's for, if it's started from one. The experiment is then picked here.
		recipeName?: string;
		// What to fill in from when nothing is running
		previous?: Trial;
		onstarted?: (trial: Trial) => void;
	} = $props();

	const form = new NewTrialForm();
	let chosenExperiment = $state('');
	// The name filled in for a picked experiment, which a typed one replaces
	let suggested = '';
	// Read when the screen opens, as starting changes what's running
	let running = $state.raw<Trial>();
	const experiments = experimentsInScope(true);

	$effect.pre(() => {
		if (!open) return;
		untrack(() => {
			running = runningOn(trials, thisDevice.id);
			const source = running ?? previous;
			form.reset(thisDevice.id);
			suggested = '';
			if (recipeName !== undefined) {
				form.recipe = recipeName;
				chosenExperiment = '';
				return;
			}
			chosenExperiment = experimentId ?? source?.experimentId ?? '';
			if (source && source.experimentId === chosenExperiment) {
				form.name = suggested = nextName(source.name);
				form.recipe = source.recipeName;
			}
		});
	});

	const experiment = $derived(experiments.find((item) => item.id === chosenExperiment));
	// The running trial doesn't block this one, as starting ends it
	const others = () => trials.filter((trial) => trial !== running);

	function chooseExperiment(id: string) {
		chosenExperiment = id;
		if (form.name === suggested) {
			form.name = suggested = suggestedName(trialsInScope(trials, true), id);
		}
	}

	let pickExperiment = $state(false);
	let pickRecipe = $state(false);
</script>

<FullScreen
	bind:open
	title={running ? 'Start next trial' : 'Start a trial'}
	confirmLabel="Start"
	canConfirm={experiment !== undefined && form.canCreate(others())}
	onconfirm={() => {
		const trial = startTrial(form, experiment!, running);
		onstarted?.(trial);
	}}
>
	{#if running}
		<p>Ends {running.name} on day {Math.max(0, trialDay(running))}</p>
	{/if}
	<div class="fields">
		<div class="name">
			<TouchField label="Name" bind:value={form.name} />
		</div>
		<PickerField
			label="Experiment"
			value={experiment?.name ?? ''}
			onclick={() => (pickExperiment = true)}
		/>
		<PickerField label="Recipe" value={form.recipe} onclick={() => (pickRecipe = true)} />
	</div>
</FullScreen>

<ChoicePicker
	bind:open={pickExperiment}
	title="Experiment"
	options={experiments.map((item) => ({ value: item.id, label: item.name }))}
	bind:value={() => chosenExperiment, chooseExperiment}
/>
<ChoicePicker
	bind:open={pickRecipe}
	title="Recipe"
	options={recipes.map((item) => ({ value: item.name, label: item.name }))}
	bind:value={form.recipe}
/>

<style>
	p {
		@apply --m3-title-large;
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
	}

	.name {
		display: grid;
		grid-column: 1 / -1;
	}
</style>
