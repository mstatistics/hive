<script lang="ts">
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import iconChart from '@ktibow/iconset-material-symbols/show-chart';
	import iconEdit from '@ktibow/iconset-material-symbols/edit';
	import { changes } from '#lib/lifecycle.svelte.ts';
	import { MOCK_NOW, trials, type Experiment, type Trial } from '#lib/mock.ts';
	import { experimentInScope, trialsInScope } from '#lib/scope.ts';
	import { dateStart, dayNumber, isCurrent } from '#lib/trials.ts';
	import ExperimentFields from './ExperimentFields.svelte';
	import FullScreen from './FullScreen.svelte';
	import PagedList from './PagedList.svelte';
	import Screen from './Screen.svelte';
	import StartTrialScreen from './StartTrialScreen.svelte';
	import TouchButton from './TouchButton.svelte';
	import TouchNotFound from './TouchNotFound.svelte';

	let { original }: { original: Experiment } = $props();

	const visible = $derived(experimentInScope(original, true));

	// Edits to the experiment are only kept until the page is left
	type Details = Pick<Experiment, 'name' | 'description' | 'owner'>;
	let edits = $state<Record<string, Details>>({});
	const experiment = $derived({ ...original, ...edits[original.id] });

	// Current trials first, then the newest
	const own = $derived.by(() => {
		// Starting a trial changes the sample data, which isn't reactive by itself
		void changes.count;
		return trialsInScope(trials, true)
			.filter((trial) => trial.experimentId === original.id)
			.sort(
				(a, b) =>
					Number(isCurrent(b)) - Number(isCurrent(a)) || b.startedAt.localeCompare(a.startedAt)
			);
	});

	function summary(trial: Trial): string {
		if (!isCurrent(trial)) {
			return `Completed, ${dayNumber(trial, dateStart(trial.endDate!))} days`;
		}
		const day = dayNumber(trial, MOCK_NOW.getTime());
		const state = trial.status === 'paused' ? 'Paused' : 'Running';
		return day < 0 ? state : `${state}, day ${day}`;
	}

	let editing = $state(false);
	let name = $state('');
	let owner = $state('');
	let description = $state('');

	function startEditing() {
		name = experiment.name;
		owner = experiment.owner ?? '';
		description = experiment.description;
		editing = true;
	}

	function saveDetails() {
		edits[original.id] = {
			name: name.trim(),
			description: description.trim(),
			owner: owner.trim() || undefined
		};
	}

	let adding = $state(false);
</script>

{#if visible}
	<Screen title={experiment.name} back="/experiments" backLabel="Back to Experiments">
		{#snippet actions()}
			<TouchButton icon={iconEdit} onclick={startEditing}>Details</TouchButton>
		{/snippet}
		<!-- Drawn again when a trial in it changes -->
		{#key changes.count}
			<PagedList
				items={own}
				rows={3}
				empty="No trials yet"
				href={(trial) => `/experiments/${original.id}/trials/${trial.id}`}
			>
				{#snippet item(trial)}
					{#if trial.thumbnail}
						<img src={trial.thumbnail} alt="" />
					{:else}
						<span class="no-photo"></span>
					{/if}
					<span class="lines">
						<span class="main">{trial.name}</span>
						<span class="sub" class:attention={trial.status === 'paused'}>{summary(trial)}</span>
						<span class="sub">{trial.recipeName}</span>
					</span>
				{/snippet}
			</PagedList>
		{/key}
		{#if own.length === 0}
			<div class="spacer"></div>
		{/if}
		<div class="bar">
			{#if own.length > 0}
				<TouchButton icon={iconChart} href="/experiments/{original.id}/graph">Graph</TouchButton>
			{:else}
				<TouchButton icon={iconChart} disabled>Graph</TouchButton>
			{/if}
			<TouchButton variant="filled" icon={iconAdd} onclick={() => (adding = true)}>
				New trial
			</TouchButton>
		</div>
	</Screen>

	<FullScreen
		bind:open={editing}
		title="Experiment details"
		confirmLabel="Save"
		canConfirm={name.trim() !== ''}
		onconfirm={saveDetails}
	>
		<ExperimentFields bind:name bind:owner bind:description />
	</FullScreen>

	<StartTrialScreen bind:open={adding} experimentId={original.id} />
{:else}
	<TouchNotFound message="Experiment not found" />
{/if}

<style>
	img,
	.no-photo {
		flex-shrink: 0;
		width: 7rem;
		height: 4.75rem;
		border-radius: var(--m3-shape-medium);
		background: var(--m3c-surface-container);
		object-fit: cover;
	}

	.spacer {
		flex: 1;
	}

	.bar {
		display: grid;
		flex-shrink: 0;
		grid-template-columns: 1fr 1fr;
		grid-auto-rows: 4.5rem;
		gap: 0.75rem;
	}
</style>
