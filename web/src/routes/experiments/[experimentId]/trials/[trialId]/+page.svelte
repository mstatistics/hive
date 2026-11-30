<script lang="ts">
	import { Button, Icon, SelectOutlined, TextFieldOutlined } from 'm3-svelte';
	import iconArrowBack from '@ktibow/iconset-material-symbols/arrow-back';
	import iconEdit from '@ktibow/iconset-material-symbols/edit';
	import { resolve } from '$app/paths';
	import CardDetails from '#lib/components/CardDetails.svelte';
	import CardStats from '#lib/components/CardStats.svelte';
	import CompareData from '#lib/components/CompareData.svelte';
	import FormDialog from '#lib/components/FormDialog.svelte';
	import LiveConditions from '#lib/components/LiveConditions.svelte';
	import MediaCard from '#lib/components/MediaCard.svelte';
	import TrialStatus from '#lib/components/TrialStatus.svelte';
	import { getKiosk } from '#lib/kiosk.ts';
	import { recipes, type Trial } from '#lib/mock.ts';
	import { trialsInScope } from '#lib/scope.ts';
	import { dateStart, dayNumber, formatDate, isCurrent, timeStat } from '#lib/trials.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const kiosk = getKiosk();
	// Checked here rather than in load, which doesn't know about `?frame`
	const visible = $derived(trialsInScope([data.trial], kiosk.current).length > 0);

	// Edits made here are only kept until the page is left
	type Details = Pick<Trial, 'name' | 'recipeName'>;
	let edits = $state<Record<string, Details>>({});
	const trial = $derived({ ...data.trial, ...edits[data.trial.id] });
	const current = $derived(isCurrent(trial));

	const details = $derived.by(() => {
		const started = timeStat('Started', Date.parse(trial.startedAt));
		return [
			{ label: 'Recipe', value: trial.recipeName },
			...(kiosk.current ? [] : [{ label: 'Device', value: trial.deviceName }]),
			{ label: 'Planted', value: formatDate(trial.startDate) },
			{ label: 'Started', value: `${started.value}, ${started.detail}` },
			...(trial.endDate ? [{ label: 'Ended', value: formatDate(trial.endDate) }] : [])
		];
	});

	// Edit trial form
	let editing = $state(false);
	let editName = $state('');
	let editRecipe = $state('');

	function startEditing() {
		editName = trial.name;
		editRecipe = trial.recipeName;
		editing = true;
	}

	function saveDetails() {
		edits[trial.id] = { name: editName.trim(), recipeName: editRecipe };
	}
</script>

{#if visible}
	<div class="page">
		<div class="back">
			<Button
				variant="text"
				iconType="left"
				href={resolve('/experiments/[experimentId]', { experimentId: data.experiment.id })}
			>
				<Icon icon={iconArrowBack} />
				{data.experiment.name}
			</Button>
		</div>

		<header class="page-header">
			<h1 class="page-title">{trial.name}</h1>
			<div class="edit">
				<Button
					variant="text"
					iconType="full"
					title="Edit trial"
					aria-label="Edit trial"
					onclick={startEditing}
				>
					<Icon icon={iconEdit} />
				</Button>
			</div>
		</header>

		<section class="section" aria-label={current ? 'Current conditions' : 'Summary'}>
			<MediaCard image={trial.thumbnail} placeholder="No photo yet" wide>
				{#if current}
					<TrialStatus {trial} showAge />
				{/if}
				<CardDetails items={details} />
				{#if current}
					<LiveConditions {trial} />
				{:else}
					<!-- A completed trial has no current measurements -->
					<CardStats
						stats={[
							{ label: 'Days', value: String(dayNumber(trial, dateStart(trial.endDate!))) }
						]}
					/>
				{/if}
			</MediaCard>
		</section>

		<section>
			<h2 class="section-heading">Data</h2>
			<!-- Its selection starts over for another trial -->
			{#key trial.id}
				<CompareData trials={[trial]} title={trial.name} single />
			{/key}
		</section>
	</div>

	<FormDialog
		bind:open={editing}
		headline="Edit trial"
		confirmLabel="Save"
		canSubmit={editName.trim() !== '' && editRecipe !== ''}
		onsubmit={saveDetails}
	>
		{#snippet children(submit)}
			<TextFieldOutlined label="Name" required bind:value={editName} enter={submit} />
			<div class="select">
				<SelectOutlined
					label="Recipe"
					width="anchor-size(width)"
					required
					options={recipes.map((item) => ({ text: item.name, value: item.name }))}
					bind:value={editRecipe}
				/>
			</div>
		{/snippet}
	</FormDialog>
{:else}
	<p>Trial not found</p>
{/if}

<style>
	.page {
		width: 100%;
		/* Lets the content respond to the space left beside the rail */
		container-type: inline-size;
	}

	/* Offsets the button padding so its icon lines up with the title */
	.back {
		margin: -0.5rem 0 0.5rem -1rem;
	}

	.page-header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 1.5rem;
	}

	.page-title {
		@apply --m3-display-small;
		min-width: 0;
		margin: 0;
		overflow-wrap: anywhere;
	}

	.edit {
		flex-shrink: 0;
	}

	.section {
		margin-bottom: 2.5rem;
	}

	.section-heading {
		@apply --m3-title-large;
		margin: 0 0 0.75rem;
	}

	.select {
		display: grid;
	}

	/* A smaller title on phones, so long words aren't split */
	@container (width < 400px) {
		.page-title {
			@apply --m3-headline-medium;
		}
	}
</style>
