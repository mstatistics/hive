<script lang="ts">
	import { untrack } from 'svelte';
	import { nextName, startTrial, trialDay } from '#lib/lifecycle.svelte.ts';
	import { recipes, thisDevice, trials, type Trial } from '#lib/mock.ts';
	import { parseTime } from '#lib/recipe.ts';
	import { experimentsInScope } from '#lib/scope.ts';
	import { formatClock, getClock } from '#lib/time-format.ts';
	import { NewTrialForm, runningOn } from '#lib/trial-form.svelte.ts';
	import { formatDate } from '#lib/trials.ts';
	import ChoicePicker from './ChoicePicker.svelte';
	import DatePicker from './DatePicker.svelte';
	import FullScreen from './FullScreen.svelte';
	import PickerField from './PickerField.svelte';
	import TimePicker from './TimePicker.svelte';
	import TouchField from './TouchField.svelte';

	// Starts a trial on this device, ending the one it's running. It's filled in from that
	// trial, or the last one, so starting the next takes a few taps.
	let {
		open = $bindable(false),
		experimentId,
		previous,
		onstarted
	}: {
		open?: boolean;
		// The experiment it's being added to, if that's already known
		experimentId?: string;
		// What to fill in from when nothing is running
		previous?: Trial;
		onstarted?: (trial: Trial) => void;
	} = $props();

	const clock = getClock();
	const form = new NewTrialForm();
	let chosenExperiment = $state('');
	// Read when the screen opens, as starting changes what's running
	let running = $state.raw<Trial>();
	const experiments = experimentsInScope(true);

	$effect.pre(() => {
		if (!open) return;
		untrack(() => {
			running = runningOn(trials, thisDevice.id);
			const source = running ?? previous;
			form.reset(thisDevice.id);
			chosenExperiment = experimentId ?? source?.experimentId ?? '';
			if (source && source.experimentId === chosenExperiment) {
				form.name = nextName(source.name);
				form.recipe = source.recipeName;
			}
		});
	});

	const experiment = $derived(experiments.find((item) => item.id === chosenExperiment));
	// The running trial doesn't block this one, as starting ends it
	const others = () => trials.filter((trial) => trial !== running);
	const date = $derived(
		/^\d{4}-\d{2}-\d{2}$/.test(form.startDate) ? formatDate(form.startDate) : ''
	);
	const time = $derived.by(() => {
		const minute = parseTime(form.startTime);
		return minute === undefined ? '' : formatClock(minute, clock.hour12);
	});

	let pickExperiment = $state(false);
	let pickRecipe = $state(false);
	let pickDate = $state(false);
	let pickTime = $state(false);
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
		<TouchField label="Name" bind:value={form.name} />
		<PickerField
			label="Experiment"
			value={experiment?.name ?? ''}
			onclick={() => (pickExperiment = true)}
		/>
		<PickerField label="Recipe" value={form.recipe} onclick={() => (pickRecipe = true)} />
		<PickerField label="Planting date" value={date} onclick={() => (pickDate = true)} />
		<PickerField label="Start time" value={time} onclick={() => (pickTime = true)} />
	</div>
</FullScreen>

<ChoicePicker
	bind:open={pickExperiment}
	title="Experiment"
	options={experiments.map((item) => ({ value: item.id, label: item.name }))}
	bind:value={chosenExperiment}
/>
<ChoicePicker
	bind:open={pickRecipe}
	title="Recipe"
	options={recipes.map((item) => ({ value: item.name, label: item.name }))}
	bind:value={form.recipe}
/>
<DatePicker bind:open={pickDate} title="Planting date" bind:value={form.startDate} />
<TimePicker
	bind:open={pickTime}
	title="Start time"
	value={form.startTime}
	onchange={(value) => (form.startTime = value)}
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
</style>
