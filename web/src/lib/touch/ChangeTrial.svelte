<script lang="ts">
	import { recipeOf } from '#lib/lifecycle.svelte.ts';
	import type { Trial } from '#lib/mock.ts';
	import { phaseCount } from '#lib/recipe-schedule.ts';
	import ChangePhaseScreen from './ChangePhaseScreen.svelte';
	import ChangeRecipeScreen from './ChangeRecipeScreen.svelte';
	import EndTrialScreen from './EndTrialScreen.svelte';
	import FullScreen from './FullScreen.svelte';
	import StartTrialScreen from './StartTrialScreen.svelte';

	// The Change button's choices for the trial the device is running
	let {
		open = $bindable(false),
		trial,
		onstarted
	}: { open?: boolean; trial: Trial; onstarted?: (trial: Trial) => void } = $props();

	const recipe = $derived(recipeOf(trial));

	let starting = $state(false);
	let changingRecipe = $state(false);
	let changingPhase = $state(false);
	let ending = $state(false);

	const choices = $derived([
		{ label: 'Start next trial', run: () => (starting = true), disabled: false },
		{ label: 'Change recipe', run: () => (changingRecipe = true), disabled: false },
		{
			label: 'Change phase',
			run: () => (changingPhase = true),
			// A recipe with one phase has nowhere to move to
			disabled: !recipe || phaseCount(recipe) === 1
		},
		{ label: 'End trial', run: () => (ending = true), disabled: false }
	]);
</script>

<FullScreen bind:open title="Change {trial.name}">
	<div class="choices">
		{#each choices as choice (choice.label)}
			<button type="button" disabled={choice.disabled} onclick={choice.run}>
				{choice.label}
			</button>
		{/each}
	</div>
</FullScreen>

<StartTrialScreen bind:open={starting} {onstarted} />
<ChangeRecipeScreen bind:open={changingRecipe} {trial} />
{#if recipe}
	<ChangePhaseScreen bind:open={changingPhase} {trial} />
{/if}
<EndTrialScreen bind:open={ending} {trial} />

<style>
	.choices {
		display: grid;
		flex: 1;
		grid-template-columns: 1fr 1fr;
		grid-template-rows: 1fr 1fr;
		gap: 1rem;
		min-height: 0;
		padding-block: 0.5rem;
	}

	button {
		@apply --m3-headline-medium;
		border: 0;
		border-radius: var(--m3-shape-extra-large);
		background: var(--m3c-secondary-container);
		color: var(--m3c-on-secondary-container);
		font-family: var(--m3-font);
		cursor: pointer;
	}

	button:active:not(:disabled) {
		background: color-mix(
			in srgb,
			var(--m3c-on-secondary-container) 12%,
			var(--m3c-secondary-container)
		);
	}

	button:focus-visible {
		outline: 3px solid var(--m3c-secondary);
	}

	button:disabled {
		background: color-mix(in srgb, var(--m3c-on-surface) 8%, transparent);
		color: color-mix(in srgb, var(--m3c-on-surface) 38%, transparent);
		cursor: default;
	}
</style>
