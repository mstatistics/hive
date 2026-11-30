<script lang="ts">
	import {
		Button,
		DateFieldOutlined,
		Icon,
		SelectOutlined,
		TextFieldOutlined,
		TextFieldOutlinedMultiline
	} from 'm3-svelte';
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import iconArrowBack from '@ktibow/iconset-material-symbols/arrow-back';
	import iconEdit from '@ktibow/iconset-material-symbols/edit';
	import { resolve } from '$app/paths';
	import CompareData from '#lib/components/CompareData.svelte';
	import CreateAction from '#lib/components/CreateAction.svelte';
	import FormDialog from '#lib/components/FormDialog.svelte';
	import TrialCard from '#lib/components/TrialCard.svelte';
	import { getKiosk } from '#lib/kiosk.ts';
	import {
		MOCK_NOW,
		devices,
		recipes,
		thisDevice,
		trials,
		type Experiment,
		type Trial
	} from '#lib/mock.ts';
	import { experimentInScope, trialsInScope } from '#lib/scope.ts';
	import { dateStart, isCurrent } from '#lib/trials.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const kiosk = getKiosk();
	// Checked here rather than in load, which doesn't know about `?frame`
	const visible = $derived(experimentInScope(data.experiment, kiosk.current));
	// Edits made here are only kept until the page is left
	type Details = Pick<Experiment, 'name' | 'description' | 'owner'>;
	let edits = $state<Record<string, Details>>({});
	const experiment = $derived({ ...data.experiment, ...edits[data.experiment.id] });
	// Keeps each dropdown menu as wide as its field
	const menuWidth = 'anchor-size(width)';
	const today = MOCK_NOW.toISOString().slice(0, 10);

	// Trials created here are only kept until the page is left
	let created = $state<Trial[]>([]);
	const allTrials = $derived([...trials, ...created]);

	const own = $derived(
		trialsInScope(allTrials, kiosk.current)
			.filter((trial) => trial.experimentId === experiment.id)
			.sort((a, b) => b.startDate.localeCompare(a.startDate))
	);
	const sections = $derived(
		[
			// Always shown, as it ends with the card for adding a trial
			{ title: 'Current', trials: own.filter(isCurrent), canAdd: true },
			{ title: 'Completed', trials: own.filter((trial) => !isCurrent(trial)), canAdd: false }
		].filter((section) => section.canAdd || section.trials.length > 0)
	);

	let createAction = $state<ReturnType<typeof CreateAction>>();

	// Edit experiment form
	let editing = $state(false);
	let editName = $state('');
	let editDescription = $state('');
	let editOwner = $state('');

	function startEditing() {
		editName = experiment.name;
		editDescription = experiment.description;
		editOwner = experiment.owner ?? '';
		editing = true;
	}

	function saveDetails() {
		edits[experiment.id] = {
			name: editName.trim(),
			description: editDescription.trim(),
			owner: editOwner.trim() || undefined
		};
	}

	// New trial form
	let name = $state('');
	let recipe = $state('');
	let deviceId = $state('');
	let startDate = $state(today);
	let startTime = $state('');

	// A device runs at most one unfinished trial, in this experiment or any other
	const deviceOptions = $derived(
		devices.map((device) => {
			const busy = allTrials.find((trial) => trial.deviceId === device.id && isCurrent(trial));
			let note = '';
			if (busy) note = ` – in use by ${busy.name}`;
			else if (device.status === 'offline') note = ' – offline';
			return { text: device.name + note, value: device.id, disabled: busy !== undefined };
		})
	);
	const freeDevices = $derived(deviceOptions.filter((option) => !option.disabled).length);
	// Kiosk mode has no device to choose: a new trial runs on this one
	const runningHere = $derived(
		allTrials.find((trial) => trial.deviceId === thisDevice.id && isCurrent(trial))
	);
	const chosenDevice = $derived(kiosk.current ? thisDevice.id : deviceId);
	const canCreate = $derived(
		name.trim() !== '' &&
			recipe !== '' &&
			deviceOptions.some((option) => option.value === chosenDevice && !option.disabled) &&
			!Number.isNaN(dateStart(startDate)) &&
			startedAt() !== undefined
	);

	function resetForm() {
		name = '';
		recipe = '';
		deviceId = '';
		startDate = today;
		startTime = MOCK_NOW.toTimeString().slice(0, 5);
	}

	// The form's date and local time as a UTC timestamp
	function startedAt(): string | undefined {
		const time = new Date(`${startDate}T${startTime}`);
		return Number.isNaN(time.getTime()) ? undefined : time.toISOString();
	}

	function createTrial() {
		created.push({
			id: `new-${created.length + 1}`,
			name: name.trim(),
			experimentId: experiment.id,
			experimentName: experiment.name,
			recipeName: recipe,
			deviceId: chosenDevice,
			deviceName: devices.find((device) => device.id === chosenDevice)!.name,
			startDate,
			startedAt: startedAt()!,
			status: 'active'
		});
	}
</script>

{#if visible}
	<div class="page">
		<div class="back">
			<Button variant="text" iconType="left" href={resolve('/experiments')}>
				<Icon icon={iconArrowBack} />
				Experiments
			</Button>
		</div>

		<header class="page-header">
			<div class="heading">
				<h1 class="page-title">{experiment.name}</h1>
				<div class="description-row">
					<p class="description" class:unset={!experiment.description}>
						{experiment.description || 'No description'}
					</p>
					<div class="edit">
						<Button
							variant="text"
							iconType="full"
							title="Edit experiment"
							aria-label="Edit experiment"
							onclick={startEditing}
						>
							<Icon icon={iconEdit} />
						</Button>
					</div>
				</div>
				{#if experiment.owner}
					<p class="owner">Owner: {experiment.owner}</p>
				{/if}
			</div>
			<div class="actions">
				{#if own.length > 0}
					<Button variant="text" href="#compare">Compare data</Button>
				{/if}
				{#key experiment.id}
					<CreateAction
						bind:this={createAction}
						label="New trial"
						{canCreate}
						onopen={resetForm}
						oncreate={createTrial}
					>
						{#snippet children(submit)}
							<TextFieldOutlined label="Name" required bind:value={name} enter={submit} />
							<div class="select">
								<SelectOutlined
									label="Recipe"
									width={menuWidth}
									required
									options={recipes.map((item) => ({ text: item.name, value: item.name }))}
									bind:value={recipe}
								/>
							</div>
							{#if kiosk.current}
								{#if runningHere}
									<p class="warning">Complete {runningHere.name} before starting another trial.</p>
								{/if}
							{:else}
								<div class="select">
									<SelectOutlined
										label="Device"
										width={menuWidth}
										required
										options={deviceOptions}
										bind:value={deviceId}
									/>
								</div>
								{#if freeDevices === 0}
									<p class="warning">
										Every device is running a trial. Complete one to free its device.
									</p>
								{/if}
							{/if}
							<DateFieldOutlined label="Planting date" required bind:value={startDate} />
							<TextFieldOutlined
								label="Start time"
								type="time"
								required
								bind:value={startTime}
								enter={submit}
							/>
						{/snippet}
					</CreateAction>
				{/key}
			</div>
		</header>

		<FormDialog
			bind:open={editing}
			headline="Edit experiment"
			confirmLabel="Save"
			canSubmit={editName.trim() !== ''}
			onsubmit={saveDetails}
		>
			{#snippet children(submit)}
				<TextFieldOutlined label="Name" required bind:value={editName} enter={submit} />
				<TextFieldOutlined label="Owner (optional)" bind:value={editOwner} enter={submit} />
				<TextFieldOutlinedMultiline label="Description (optional)" bind:value={editDescription} />
			{/snippet}
		</FormDialog>

		{#each sections as section (section.title)}
			<section class="section">
				<h2 class="section-heading">{section.title}</h2>
				<ul class="grid">
					{#each section.trials as trial (trial.id)}
						<li>
							<TrialCard {trial} />
						</li>
					{/each}
					{#if section.canAdd}
						<li>
							<button type="button" class="shadow-card" onclick={() => createAction?.show()}>
								<Icon icon={iconAdd} size={32} />
								<span class="shadow-title">New trial</span>
								<span class="shadow-note">
									{#if kiosk.current}
										{#if runningHere}
											{runningHere.name} is still running
										{/if}
									{:else if freeDevices === 0}
										No free devices
									{:else}
										{freeDevices} {freeDevices === 1 ? 'device' : 'devices'} free
									{/if}
								</span>
							</button>
						</li>
					{/if}
				</ul>
			</section>
		{/each}

		{#if own.length > 0}
			<section class="section" id="compare">
				<h2 class="section-heading">Compare data</h2>
				<!-- Its selection starts over if the trials in scope change -->
				{#key `${experiment.id} ${kiosk.current}`}
					<CompareData trials={own} title={experiment.name} />
				{/key}
			</section>
		{/if}
	</div>
{:else}
	<p>Experiment not found</p>
{/if}

<style>
	.page {
		width: 100%;
		container-type: inline-size;
	}

	/* Offsets the button padding so its icon lines up with the title */
	.back {
		margin: -0.5rem 0 0.5rem -1rem;
	}

	.page-header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.heading {
		flex: 1 1 20rem;
		min-width: 0;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0 0 0.5rem;
		overflow-wrap: anywhere;
	}

	.description-row {
		display: flex;
		align-items: flex-start;
		gap: 0.25rem;
	}

	/* Centers the 40px button on the first line of text without adding space around it */
	.edit {
		flex-shrink: 0;
		margin-block: -0.5rem;
	}

	.description {
		min-width: 0;
		overflow-wrap: anywhere;
		@apply --m3-body-large;
		margin: 0;
		color: var(--m3c-on-surface-variant);
	}

	.description.unset {
		font-style: italic;
	}

	.owner {
		@apply --m3-body-medium;
		margin: 0.25rem 0 0;
		color: var(--m3c-on-surface-variant);
	}

	.actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.section {
		margin-bottom: 2.5rem;
	}

	/* Lets the page end on the graphs */
	#compare {
		margin-bottom: 0;
	}

	.section-heading {
		@apply --m3-title-large;
		margin: 0 0 0.75rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.grid li {
		min-width: 0;
	}

	/* An outline of the next card, which creates it */
	.shadow-card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		width: 100%;
		height: 100%;
		min-height: 14rem;
		padding: 1rem;
		border: 2px dashed var(--m3c-outline-variant);
		border-radius: var(--m3-card-shape);
		background: transparent;
		color: var(--m3c-primary);
		font-family: inherit;
		cursor: pointer;
		transition: background-color var(--m3-easing-fast);
	}

	@media (hover: hover) {
		.shadow-card:hover {
			background: color-mix(in srgb, var(--m3c-primary) 8%, transparent);
		}
	}

	.shadow-card:focus-visible,
	.shadow-card:active {
		background: color-mix(in srgb, var(--m3c-primary) 12%, transparent);
	}

	.shadow-card:focus-visible {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: 2px;
	}

	.shadow-title {
		@apply --m3-title-medium;
	}

	.shadow-note {
		@apply --m3-body-small;
		color: var(--m3c-on-surface-variant);
	}

	.warning {
		@apply --m3-body-medium;
		margin: 0;
		color: var(--m3c-error);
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

	@media (width < 600px) {
		/* Keeps the end of the page clear of the FAB */
		.page {
			padding-bottom: 5rem;
		}
	}
</style>
