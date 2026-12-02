<script lang="ts">
	import { SelectOutlined, TextFieldOutlined } from 'm3-svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import CreateAction from '#lib/components/CreateAction.svelte';
	import { changes, startTrial, suggestedName } from '#lib/lifecycle.svelte.ts';
	import { experiments, trials, type Recipe } from '#lib/mock.ts';
	import { NewTrialForm, deviceOptions as optionsFor } from '#lib/trial-form.svelte.ts';

	// Starts a trial of a recipe in the experiment the user picks
	let { recipe, unsaved }: { recipe: Recipe; unsaved: boolean } = $props();

	// Keeps each dropdown menu as wide as its field
	const menuWidth = 'anchor-size(width)';

	const form = new NewTrialForm();
	let experimentId = $state('');
	// The name filled in for the chosen experiment, which a typed one replaces
	let suggested = '';

	const experiment = $derived(experiments.find((item) => item.id === experimentId));
	const deviceOptions = $derived.by(() => {
		// Starting a trial changes the sample data, which isn't reactive by itself
		void changes.count;
		return optionsFor(trials);
	});
	const noneFree = $derived(deviceOptions.every((option) => option.disabled));

	function reset() {
		form.reset();
		form.recipe = recipe.name;
		experimentId = '';
		suggested = '';
	}

	function chooseExperiment(id: string) {
		experimentId = id;
		if (form.name === suggested) form.name = suggested = suggestedName(trials, id);
	}

	function create() {
		const trial = startTrial(form, experiment!);
		goto(
			resolve('/experiments/[experimentId]/trials/[trialId]', {
				experimentId: trial.experimentId,
				trialId: trial.id
			})
		);
	}
</script>

<CreateAction
	label="New trial"
	canCreate={experiment !== undefined && form.canCreate(trials)}
	onopen={reset}
	oncreate={create}
>
	{#snippet children(submit)}
		<div class="select">
			<SelectOutlined
				label="Experiment"
				width={menuWidth}
				required
				options={experiments
					.map((item) => ({ text: item.name, value: item.id }))
					.sort((a, b) => a.text.localeCompare(b.text))}
				bind:value={() => experimentId, chooseExperiment}
			/>
		</div>
		<TextFieldOutlined label="Name" required bind:value={form.name} enter={submit} />
		<div class="select">
			<SelectOutlined
				label="Device"
				width={menuWidth}
				required
				options={deviceOptions}
				bind:value={form.deviceId}
			/>
		</div>
		{#if noneFree}
			<p class="warning">Every device is running a trial. Complete one to free its device.</p>
		{/if}
		{#if unsaved}
			<p class="warning">Your unsaved changes won't be in this trial.</p>
		{/if}
	{/snippet}
</CreateAction>

<style>
	.select {
		display: grid;
	}

	.warning {
		@apply --m3-body-medium;
		margin: 0;
		color: var(--m3c-error);
	}
</style>
