<script lang="ts">
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import iconDelete from '@ktibow/iconset-material-symbols/delete';
	import iconEarlier from '@ktibow/iconset-material-symbols/arrow-upward';
	import iconLater from '@ktibow/iconset-material-symbols/arrow-downward';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { RecipeDraft } from '#lib/recipe-draft.svelte.ts';
	import {
		channelTypes,
		curveSummary,
		formatAmount,
		isOff,
		lightKeys,
		setpointGroups,
		type Channel,
		type ChannelKey,
		type Phase,
		type SetpointGroup
	} from '#lib/recipe.ts';
	import PagedList from './PagedList.svelte';
	import Screen from './Screen.svelte';
	import TouchButton from './TouchButton.svelte';
	import TouchCurve from './TouchCurve.svelte';
	import TouchField from './TouchField.svelte';
	import SetpointLine from './SetpointLine.svelte';

	// The recipe builder as a series of screens: details, phases, one phase, a group of its
	// setpoints, one setpoint, and its curve. The draft lasts while moving between them.
	const draft = new RecipeDraft();

	type Step = 'details' | 'phases' | 'phase' | 'group' | 'setpoint' | 'curve';
	let step = $state<Step>('details');
	// By ID, which stays the same when phases are reordered
	let phaseId = $state<number>();
	let key = $state<ChannelKey>('temperature');
	// The group that was opened, such as Light
	let groupLabel = $state<string>();
	let phasePage = $state(0);
	const named = $derived(draft.name.trim() !== '');

	type Group = Extract<SetpointGroup, { keys: ChannelKey[] }>;
	const isGroup = (item: SetpointGroup): item is Group => 'keys' in item;
	const group = $derived(setpointGroups.filter(isGroup).find((g) => g.label === groupLabel));

	const index = $derived(draft.phases.findIndex((phase) => phase.id === phaseId));
	const phase = $derived(draft.phases[index]);

	function describe(item: Phase, channel: ChannelKey): string {
		const value = item.channels[channel];
		// One the phase doesn't have yet is just off
		if (!value) return 'Off';
		if (value.invalid !== undefined) return 'Fix value';
		const type = channelTypes[channel];
		if (value.points.length > 1) return curveSummary(value.points, type);
		return formatAmount(value.points[0]?.value ?? 0, type);
	}

	const invalid = (item: Phase, keys: ChannelKey[]) =>
		keys.some((channel) => item.channels[channel]?.invalid !== undefined);

	// What a group has on, naming it if it's only one
	function describeGroup(item: Phase, keys: ChannelKey[]): string {
		if (invalid(item, keys)) return 'Fix value';
		const on = keys.filter((channel) => !isOff(item.channels[channel]?.points ?? []));
		if (on.length === 0) return 'Off';
		if (on.length > 1) return `${on.length} of ${keys.length} on`;
		return `${channelTypes[on[0]].label}: ${describe(item, on[0])}`;
	}

	function openPhase(item: Phase) {
		phaseId = item.id;
		step = 'phase';
	}

	function openTile(item: SetpointGroup) {
		if (isGroup(item)) {
			groupLabel = item.label;
			step = 'group';
		} else {
			key = item.key;
			step = 'setpoint';
		}
	}

	function openCurve(channel: ChannelKey) {
		key = channel;
		step = 'curve';
	}

	function addPhase() {
		draft.addPhase();
		// Shows the page the new phase landed on
		phasePage = Number.MAX_SAFE_INTEGER;
	}

	function removePhase() {
		const at = index;
		step = 'phases';
		draft.removePhase(at);
	}

	// A phase gets a setpoint only once it's changed, never from looking at it
	const read = (channel: ChannelKey): Channel => phase?.channels[channel] ?? { points: [] };

	// Other lights, drawn faintly behind a light's curve
	const references = $derived(
		phase && lightKeys.includes(key)
			? lightKeys
					.filter((other) => other !== key)
					.map((other) => ({
						type: channelTypes[other],
						points: phase.channels[other]?.points ?? []
					}))
			: undefined
	);

	function save() {
		draft.save();
		goto(resolve('/recipes'));
	}
</script>

{#if step === 'details'}
	<Screen title="New recipe" back="/recipes" backLabel="Cancel and go to Recipes">
		{#snippet actions()}
			<TouchButton variant="filled" disabled={!named} onclick={() => (step = 'phases')}>
				Next: phases
			</TouchButton>
		{/snippet}
		<TouchField label="Name" bind:value={draft.name} />
		<TouchField label="Owner (optional)" bind:value={draft.owner} />
		<TouchField label="Description (optional)" bind:value={draft.description} />
	</Screen>
{:else if step === 'phases'}
	<Screen title="Phases" onback={() => (step = 'details')} backLabel="Back to details">
		{#snippet actions()}
			<TouchButton variant="filled" disabled={draft.problem !== ''} onclick={save}>
				Save recipe
			</TouchButton>
		{/snippet}
		<PagedList
			items={draft.phases}
			rows={4}
			onselect={openPhase}
			empty="No phases yet"
			bind:page={phasePage}
		>
			{#snippet item(entry)}
				{@const at = draft.phases.indexOf(entry)}
				<span class="lines">
					<span class="main">Phase {at + 1}</span>
					{#if draft.isLast(at)}
						<span class="sub">{draft.dayRanges[at] || 'Until the trial ends'}</span>
					{:else if draft.length(entry) === 0}
						<span class="sub attention">Needs a length in whole days</span>
					{:else}
						<span class="sub">
							{draft.length(entry)}
							{draft.length(entry) === 1 ? 'day' : 'days'}{draft.dayRanges[at]
								? `, ${draft.dayRanges[at].toLowerCase()}`
								: ''}
						</span>
					{/if}
				</span>
			{/snippet}
		</PagedList>
		{#if draft.phases.length === 0}
			<div class="spacer"></div>
		{/if}
		<div class="footer">
			<span class="problem" aria-live="polite">{draft.problem}</span>
			<TouchButton icon={iconAdd} onclick={addPhase}>Add phase</TouchButton>
		</div>
	</Screen>
{:else if phase && step === 'phase'}
	<Screen title="Phase {index + 1}" onback={() => (step = 'phases')} backLabel="Back to phases">
		{#snippet actions()}
			{#if draft.phases.length > 1}
				<TouchButton
					icon={iconEarlier}
					label="Move phase earlier"
					disabled={index === 0}
					onclick={() => draft.movePhase(index, -1)}
				/>
				<TouchButton
					icon={iconLater}
					label="Move phase later"
					disabled={index === draft.phases.length - 1}
					onclick={() => draft.movePhase(index, 1)}
				/>
				<TouchButton icon={iconDelete} onclick={removePhase}>Remove</TouchButton>
			{/if}
		{/snippet}
		<div class="length">
			<!-- The last phase has no length: it lasts until the trial is ended -->
			{#if !draft.isLast(index)}
				<TouchField
					label="Length (days)"
					inputmode="numeric"
					error={draft.length(phase) === 0}
					bind:value={phase.days}
				/>
			{/if}
			<span>{draft.dayRanges[index]}</span>
		</div>
		<PagedList items={setpointGroups} rows={2} columns={3} onselect={openTile}>
			{#snippet item(entry)}
				{#if isGroup(entry)}
					<span class="swatches">
						{#each entry.keys as member (member)}
							<span class="swatch" style:background={channelTypes[member].color}></span>
						{/each}
					</span>
					<span class="lines">
						<span class="main">{entry.label}</span>
						<span class="sub" class:attention={invalid(phase, entry.keys)}>
							{describeGroup(phase, entry.keys)}
						</span>
					</span>
				{:else}
					{@render setpointTile(entry.key)}
				{/if}
			{/snippet}
		</PagedList>
	</Screen>
{:else if phase && group && step === 'group'}
	<Screen
		title="Phase {index + 1}: {group.label}"
		onback={() => (step = 'phase')}
		backLabel="Back to the phase"
	>
		{#each group.keys as member (member)}
			{@render setpointLine(member)}
		{/each}
	</Screen>
{:else if phase && step === 'setpoint'}
	<Screen
		title="Phase {index + 1}: {channelTypes[key].label}"
		onback={() => (step = 'phase')}
		backLabel="Back to the phase"
	>
		{@render setpointLine(key)}
	</Screen>
{:else if phase && step === 'curve'}
	<!-- Back goes to the whole phase, ready for the next setpoint -->
	<Screen
		title="{channelTypes[key].label} over the day"
		onback={() => (step = 'phase')}
		backLabel="Back to the phase"
	>
		<TouchCurve
			type={channelTypes[key]}
			bind:channel={() => read(key), (value) => (phase.channels[key] = value)}
			{references}
		/>
	</Screen>
{/if}

{#snippet setpointLine(member: ChannelKey)}
	<SetpointLine
		type={channelTypes[member]}
		bind:channel={() => read(member), (value) => (phase.channels[member] = value)}
		oncurve={() => openCurve(member)}
	/>
{/snippet}

{#snippet setpointTile(member: ChannelKey)}
	<span class="swatch" style:background={channelTypes[member].color}></span>
	<span class="lines">
		<span class="main">{channelTypes[member].label}</span>
		<span class="sub" class:attention={phase.channels[member]?.invalid !== undefined}>
			{describe(phase, member)}
		</span>
	</span>
{/snippet}

<style>
	.spacer {
		flex: 1;
	}

	.footer {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.75rem;
	}

	.problem {
		@apply --m3-title-medium;
		flex: 1;
		color: var(--m3c-on-surface-variant);
	}

	.length {
		display: grid;
		flex-shrink: 0;
		grid-auto-columns: auto;
		grid-auto-flow: column;
		justify-content: start;
		align-items: center;
		gap: 1rem;
		min-height: 5rem;
	}

	.length > :global(.touch-field) {
		width: 14rem;
	}

	.length span {
		@apply --m3-title-large;
		color: var(--m3c-on-surface-variant);
	}

	.swatches {
		display: grid;
		flex-shrink: 0;
		grid-template-columns: repeat(2, auto);
		gap: 0.125rem;
	}

	.swatches .swatch {
		width: 0.625rem;
		height: 0.625rem;
	}

	.swatch {
		flex-shrink: 0;
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
	}
</style>
