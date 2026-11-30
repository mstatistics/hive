<script lang="ts">
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import iconChart from '@ktibow/iconset-material-symbols/show-chart';
	import iconScience from '@ktibow/iconset-material-symbols/science';
	import { idle, recipeOf, trialDay } from '#lib/lifecycle.svelte.ts';
	import { thisDevice, trials } from '#lib/mock.ts';
	import { phaseAt, phaseLine } from '#lib/recipe-schedule.ts';
	import { runningOn } from '#lib/trial-form.svelte.ts';
	import ChangeTrial from './ChangeTrial.svelte';
	import Screen from './Screen.svelte';
	import StartTrialScreen from './StartTrialScreen.svelte';
	import TouchButton from './TouchButton.svelte';
	import TouchTrialView from './TouchTrialView.svelte';

	// The page draws this again after any change, so these are read once
	const trial = runningOn(trials, thisDevice.id);
	const href = trial && `/experiments/${trial.experimentId}/trials/${trial.id}`;
	const recipe = trial && recipeOf(trial);
	const phase =
		trial && recipe ? phaseLine(phaseAt(trial, recipe, trialDay(trial)), trialDay(trial)) : '';
	const last = trials.find((item) => item.id === idle.lastTrialId);

	let changing = $state(false);
	let starting = $state(false);
</script>

{#if trial}
	<Screen title={trial.name}>
		<TouchTrialView {trial}>
			<p class="phase">{phase}</p>
			<div class="actions">
				<TouchButton icon={iconChart} href="{href}/graph">Graph</TouchButton>
				<TouchButton {href}>Open trial</TouchButton>
				<TouchButton variant="filled" onclick={() => (changing = true)}>Change</TouchButton>
			</div>
		</TouchTrialView>
	</Screen>
	<ChangeTrial bind:open={changing} {trial} />
{:else}
	<Screen title="No active trial">
		{#if idle.after}
			<p class="after">
				{idle.after === 'keep' ? 'Keeping the last conditions' : 'Everything is off'}
			</p>
		{/if}
		<div class="idle">
			<TouchButton variant="filled" icon={iconAdd} onclick={() => (starting = true)}>
				Start a trial
			</TouchButton>
			<TouchButton icon={iconScience} href="/experiments">Experiments</TouchButton>
		</div>
	</Screen>
	<StartTrialScreen bind:open={starting} previous={last} />
{/if}

<style>
	p {
		margin: 0;
	}

	.phase {
		@apply --m3-title-medium;
		flex-shrink: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.after {
		@apply --m3-title-large;
	}

	.actions,
	.idle {
		display: grid;
		flex-shrink: 0;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		grid-auto-rows: 4.5rem;
		gap: 0.5rem;
	}

	.actions :global(.touch-button) {
		min-width: 0;
		padding-inline: 0.5rem;
	}
</style>
