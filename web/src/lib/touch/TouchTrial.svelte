<script lang="ts">
	import iconChart from '@ktibow/iconset-material-symbols/show-chart';
	import iconEdit from '@ktibow/iconset-material-symbols/edit';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { editTrial, recipeOf, trialDay } from '#lib/lifecycle.svelte.ts';
	import { recipes, type Experiment, type Trial } from '#lib/mock.ts';
	import { phaseAt, phaseLine } from '#lib/recipe-schedule.ts';
	import { trialsInScope } from '#lib/scope.ts';
	import { formatClock, getClock } from '#lib/time-format.ts';
	import { formatDate, isCurrent, timeStat } from '#lib/trials.ts';
	import ChangeTrial from './ChangeTrial.svelte';
	import ChoicePicker from './ChoicePicker.svelte';
	import FullScreen from './FullScreen.svelte';
	import PickerField from './PickerField.svelte';
	import Screen from './Screen.svelte';
	import TouchButton from './TouchButton.svelte';
	import TouchField from './TouchField.svelte';
	import TouchNotFound from './TouchNotFound.svelte';
	import TouchTrialView from './TouchTrialView.svelte';

	// The page draws this again after any change to a trial
	let { experiment, trial }: { experiment: Experiment; trial: Trial } = $props();

	const clock = getClock();
	const visible = $derived(trialsInScope([trial], true).length > 0);
	const current = $derived(isCurrent(trial));

	const facts = $derived.by(() => {
		const start = new Date(trial.startedAt);
		const started = timeStat('Started', start.getTime());
		const time = formatClock(start.getHours() * 60 + start.getMinutes(), clock.hour12);
		const recipe = recipeOf(trial);
		const day = trialDay(trial);
		return [
			{ label: 'Recipe', value: trial.recipeName },
			...(current && recipe
				? [{ label: 'Now', value: phaseLine(phaseAt(trial, recipe, day), day) }]
				: []),
			{ label: 'Planted', value: formatDate(trial.startDate) },
			{ label: 'Started', value: `${started.value}, ${time}` },
			...(trial.endDate ? [{ label: 'Ended', value: formatDate(trial.endDate) }] : [])
		];
	});

	let changing = $state(false);

	let editing = $state(false);
	let picking = $state(false);
	let name = $state('');
	let recipe = $state('');

	function startEditing() {
		name = trial.name;
		recipe = trial.recipeName;
		editing = true;
	}
</script>

{#if visible}
	<Screen
		title={trial.name}
		back="/experiments/{experiment.id}"
		backLabel="Back to {experiment.name}"
	>
		{#snippet actions()}
			<TouchButton icon={iconEdit} label="Edit trial" onclick={startEditing} />
			{#if current}
				<TouchButton onclick={() => (changing = true)}>Change</TouchButton>
			{/if}
			<TouchButton
				variant="filled"
				icon={iconChart}
				href="/experiments/{experiment.id}/trials/{trial.id}/graph"
			>
				Graph
			</TouchButton>
		{/snippet}
		<TouchTrialView {trial}>
			<dl>
				{#each facts as fact (fact.label)}
					<div>
						<dt>{fact.label}</dt>
						<dd>{fact.value}</dd>
					</div>
				{/each}
			</dl>
		</TouchTrialView>
	</Screen>

	{#if current}
		<ChangeTrial bind:open={changing} {trial} onstarted={() => goto(resolve('/'))} />
	{/if}

	<!-- A running trial's recipe is changed under Change, which notes when. A completed
	     one's can be corrected here. -->
	<FullScreen
		bind:open={editing}
		title="Edit trial"
		confirmLabel="Save"
		canConfirm={name.trim() !== '' && recipe !== ''}
		onconfirm={() => editTrial(trial, name.trim(), recipe)}
	>
		<TouchField label="Name" bind:value={name} />
		{#if !current}
			<PickerField label="Recipe" value={recipe} onclick={() => (picking = true)} />
		{/if}
	</FullScreen>

	<ChoicePicker
		bind:open={picking}
		title="Recipe"
		options={recipes.map((item) => ({ value: item.name, label: item.name }))}
		bind:value={recipe}
	/>
{:else}
	<TouchNotFound message="Trial not found" />
{/if}

<style>
	dl {
		display: grid;
		flex-shrink: 0;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.5rem 1rem;
		margin: 0;
	}

	dt {
		@apply --m3-label-large;
		color: var(--m3c-on-surface-variant);
	}

	dd {
		@apply --m3-title-medium;
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
