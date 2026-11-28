<script lang="ts">
	import {
		Button,
		Icon,
		Menu,
		MenuItem,
		TextFieldOutlined,
		TextFieldOutlinedMultiline
	} from 'm3-svelte';
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import iconArrowBack from '@ktibow/iconset-material-symbols/arrow-back';
	import iconArrowDown from '@ktibow/iconset-material-symbols/arrow-downward';
	import iconArrowUp from '@ktibow/iconset-material-symbols/arrow-upward';
	import iconClose from '@ktibow/iconset-material-symbols/close';
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import SetpointRow from '#lib/components/SetpointRow.svelte';
	import { recipes } from '#lib/mock.ts';
	import {
		channelTypes,
		lightKeys,
		newPhase,
		optionalKeys,
		type ChannelKey,
		type Phase
	} from '#lib/recipe.ts';

	let name = $state('');
	let owner = $state('');
	let description = $state('');
	let nextId = 2;
	let phases = $state<Phase[]>([newPhase(1)]);

	// One graph is open at a time
	let openGraph = $state<string>();
	// The phase whose "Add setpoint" menu is open
	let menu = $state<number>();

	const length = (phase: Phase) => (/^[1-9]\d{0,3}$/.test(phase.days) ? Number(phase.days) : 0);

	// Phases run back to back from the planting date, day 0
	const dayRanges = $derived.by(() => {
		let start: number | undefined = 0;
		return phases.map((phase) => {
			const days = length(phase);
			if (start === undefined || days === 0) {
				start = undefined;
				return '';
			}
			const range = days === 1 ? `Day ${start}` : `Days ${start}–${start + days - 1}`;
			start += days;
			return range;
		});
	});

	// The first thing stopping a save
	const problem = $derived.by(() => {
		if (name.trim() === '') return 'Name the recipe to save it.';
		for (const [index, phase] of phases.entries()) {
			if (length(phase) === 0) return `Give phase ${index + 1} a length in whole days.`;
			if (Object.values(phase.channels).some((channel) => channel.invalid !== undefined)) {
				return `Fix the highlighted value in phase ${index + 1}.`;
			}
		}
		return '';
	});

	// Phases are numbered by position, so moving one renumbers them
	async function movePhase(index: number, by: -1 | 1) {
		const target = index + by;
		const button = document.activeElement as HTMLButtonElement | null;
		[phases[index], phases[target]] = [phases[target], phases[index]];
		await tick();
		// Reordering can drop focus. At either end this button is now disabled, so use the other.
		const next = button?.disabled
			? button.closest('.phase-actions')?.querySelector<HTMLButtonElement>('button:enabled')
			: button;
		next?.focus();
		next?.scrollIntoView({ block: 'nearest' });
	}

	function removeSetpoint(phase: Phase, key: ChannelKey) {
		delete phase.channels[key];
	}

	function addSetpoint(phase: Phase, key: ChannelKey) {
		phase.channels[key] = { points: [] };
		menu = undefined;
	}

	// Only a summary is kept, for this visit, so it shows up in the list. The setpoints
	// themselves aren't saved until the schema can hold them.
	function save() {
		recipes.push({
			id: `new-${recipes.length + 1}`,
			name: name.trim(),
			description: description.trim(),
			owner: owner.trim() || undefined,
			stages: phases.length,
			days: phases.reduce((total, phase) => total + length(phase), 0)
		});
		goto(resolve('/recipes'));
	}
</script>

<svelte:window
	onkeydown={(event) => event.key === 'Escape' && (menu = undefined)}
	onclick={(event) => {
		if (!(event.target as Element).closest('.add-setpoint')) menu = undefined;
	}}
/>

<div class="page">
	<div class="back">
		<Button variant="text" iconType="left" href={resolve('/recipes')}>
			<Icon icon={iconArrowBack} />
			Recipes
		</Button>
	</div>

	<h1 class="page-title">New recipe</h1>

	<div class="details">
		<div class="field"><TextFieldOutlined label="Name" required bind:value={name} /></div>
		<div class="field"><TextFieldOutlined label="Owner (optional)" bind:value={owner} /></div>
		<div class="field wide">
			<TextFieldOutlinedMultiline label="Description (optional)" bind:value={description} />
		</div>
	</div>

	{#each phases as phase, index (phase.id)}
		<section class="phase" aria-labelledby="phase-{phase.id}">
			<div class="phase-header">
				<h2 class="phase-title" id="phase-{phase.id}">Phase {index + 1}</h2>
				<div class="length">
					<TextFieldOutlined
						label="Length (days)"
						inputmode="numeric"
						error={length(phase) === 0}
						bind:value={phase.days}
					/>
				</div>
				<span class="range">{dayRanges[index]}</span>
				{#if phases.length > 1}
					<div class="phase-actions">
						<Button
							variant="text"
							iconType="full"
							title="Move phase up"
							aria-label="Move phase {index + 1} up"
							disabled={index === 0}
							onclick={() => movePhase(index, -1)}
						>
							<Icon icon={iconArrowUp} />
						</Button>
						<Button
							variant="text"
							iconType="full"
							title="Move phase down"
							aria-label="Move phase {index + 1} down"
							disabled={index === phases.length - 1}
							onclick={() => movePhase(index, 1)}
						>
							<Icon icon={iconArrowDown} />
						</Button>
						<Button variant="text" onclick={() => phases.splice(index, 1)}>Remove phase</Button>
					</div>
				{/if}
			</div>

			{#snippet row(key: ChannelKey)}
				{@const graph = `${phase.id}:${key}`}
				<SetpointRow
					type={channelTypes[key]}
					bind:channel={() => phase.channels[key]!, (value) => (phase.channels[key] = value)}
					open={openGraph === graph}
					ontoggle={() => (openGraph = openGraph === graph ? undefined : graph)}
					references={lightKeys.includes(key)
						? lightKeys
								.filter((other) => other !== key)
								.map((other) => ({
									type: channelTypes[other],
									points: phase.channels[other]!.points
								}))
						: undefined}
				>
					{#snippet extra()}
						{#if optionalKeys.includes(key)}
							<Button
								variant="text"
								iconType="full"
								title="Remove {channelTypes[key].label}"
								aria-label="Remove {channelTypes[key].label}"
								onclick={() => removeSetpoint(phase, key)}
							>
								<Icon icon={iconClose} />
							</Button>
						{/if}
					{/snippet}
				</SetpointRow>
			{/snippet}

			<div class="group">{@render row('temperature')}</div>

			<div class="group">
				<h3 class="group-title">Light</h3>
				{#each lightKeys as key (key)}
					{@render row(key)}
				{/each}
			</div>

			{#each optionalKeys as key (key)}
				{#if phase.channels[key]}
					<div class="group">{@render row(key)}</div>
				{/if}
			{/each}

			{#if optionalKeys.some((key) => !phase.channels[key])}
				<div class="add-setpoint">
					<Button
						variant="text"
						iconType="left"
						aria-haspopup="true"
						aria-expanded={menu === phase.id}
						onclick={() => (menu = menu === phase.id ? undefined : phase.id)}
					>
						<Icon icon={iconAdd} />
						Add setpoint
					</Button>
					{#if menu === phase.id}
						<div class="menu">
							<Menu>
								{#each optionalKeys.filter((key) => !phase.channels[key]) as key (key)}
									<MenuItem onclick={() => addSetpoint(phase, key)}>
										{channelTypes[key].label}
									</MenuItem>
								{/each}
							</Menu>
						</div>
					{/if}
				</div>
			{/if}
		</section>
	{/each}

	<div class="add-phase">
		<Button variant="tonal" iconType="left" onclick={() => phases.push(newPhase(nextId++))}>
			<Icon icon={iconAdd} />
			Add phase
		</Button>
	</div>

	<div class="save">
		<span class="problem" aria-live="polite">{problem}</span>
		<Button variant="text" href={resolve('/recipes')}>Cancel</Button>
		<Button disabled={problem !== ''} onclick={save}>Save recipe</Button>
	</div>
</div>

<style>
	.page {
		width: 100%;
		max-width: 52rem;
		container-type: inline-size;
		padding-bottom: 2rem;
	}

	/* Offsets the button padding so its icon lines up with the title */
	.back {
		margin: -0.5rem 0 0.5rem -1rem;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0 0 1.5rem;
	}

	.details {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.field,
	.length {
		display: grid;
	}

	.field > :global(.m3-container),
	.length > :global(.m3-container) {
		min-width: 0;
	}

	.wide {
		grid-column: 1 / -1;
	}

	.phase {
		padding-block: 1.5rem;
		border-top: 1px solid var(--m3c-outline-variant);
	}

	.phase-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1rem;
	}

	.phase-title {
		@apply --m3-title-large;
		margin: 0 0.5rem 0 0;
	}

	.length {
		width: 9rem;
	}

	.range {
		@apply --m3-body-medium;
		color: var(--m3c-on-surface-variant);
	}

	.phase-actions {
		display: flex;
		align-items: center;
		margin-left: auto;
	}

	.group {
		margin-top: 1rem;
	}

	.group-title {
		@apply --m3-title-medium;
		margin: 0;
	}

	.add-setpoint {
		position: relative;
		width: fit-content;
		margin: 0.5rem 0 0 -1rem;
	}

	.menu {
		position: absolute;
		top: 100%;
		left: 1rem;
		z-index: 3;
		display: grid;
		min-width: 10rem;
	}

	.add-phase {
		padding-block: 1rem 2rem;
		border-top: 1px solid var(--m3c-outline-variant);
	}

	.save {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	.problem {
		@apply --m3-body-medium;
		margin-right: auto;
		color: var(--m3c-on-surface-variant);
	}

	@container (width < 500px) {
		.details {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
