<script lang="ts">
	import { changeRecipe } from '#lib/lifecycle.svelte.ts';
	import { recipes, type Trial } from '#lib/mock.ts';
	import { phaseCount, recipeSummary } from '#lib/recipe-schedule.ts';
	import ChoicePicker from './ChoicePicker.svelte';
	import FullScreen from './FullScreen.svelte';
	import PickerField from './PickerField.svelte';

	// Gives the running trial another recipe, from a chosen phase
	let { open = $bindable(false), trial }: { open?: boolean; trial: Trial } = $props();

	let name = $state('');
	let phase = $state('0');
	let pickRecipe = $state(false);
	let pickPhase = $state(false);

	$effect.pre(() => {
		if (!open) return;
		name = '';
		phase = '0';
	});

	const recipe = $derived(recipes.find((item) => item.name === name));
	const phases = $derived(
		Array.from({ length: recipe ? phaseCount(recipe) : 0 }, (_, index) => ({
			value: String(index),
			label: `Phase ${index + 1}`,
			detail:
				index < recipe!.phaseLengths.length
					? `${recipe!.phaseLengths[index]} days`
					: 'Until the trial ends'
		}))
	);

	function choose(next: string) {
		name = next;
		phase = '0';
	}
</script>

<FullScreen
	bind:open
	title="Change recipe"
	confirmLabel="Change"
	canConfirm={recipe !== undefined}
	onconfirm={() => changeRecipe(trial, name, Number(phase))}
>
	<PickerField label="New recipe" value={name} onclick={() => (pickRecipe = true)} />
	{#if recipe}
		<PickerField
			label="Start at"
			value="Phase {Number(phase) + 1}"
			onclick={() => (pickPhase = true)}
		/>
	{/if}
</FullScreen>

<ChoicePicker
	bind:open={pickRecipe}
	title="New recipe"
	options={recipes
		.filter((item) => item.name !== trial.recipeName)
		.map((item) => ({ value: item.name, label: item.name, detail: recipeSummary(item) }))}
	bind:value={() => name, choose}
/>
<ChoicePicker bind:open={pickPhase} title="Start at" options={phases} bind:value={phase} />
