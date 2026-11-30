<script lang="ts">
	import { untrack } from 'svelte';
	import { moveToPhase, recipeOf, setPhaseDays, trialDay } from '#lib/lifecycle.svelte.ts';
	import type { Trial } from '#lib/mock.ts';
	import { phaseAt, phaseLength } from '#lib/recipe-schedule.ts';
	import FullScreen from './FullScreen.svelte';
	import PagedList from './PagedList.svelte';
	import TouchField from './TouchField.svelte';

	// Moves the running trial to another phase today, or makes this phase longer or shorter
	let { open = $bindable(false), trial }: { open?: boolean; trial: Trial } = $props();

	const ROWS = 3;
	const recipe = $derived(recipeOf(trial)!);
	const day = $derived(Math.max(0, trialDay(trial)));
	let position = $state.raw(untrack(() => phaseAt(trial, recipeOf(trial)!, trialDay(trial))));
	let selected = $state(0);
	let days = $state('');
	let page = $state(0);

	$effect.pre(() => {
		if (!open) return;
		untrack(() => {
			position = phaseAt(trial, recipe, day);
			selected = position.index;
			days = String(position.length ?? '');
			page = Math.floor(position.index / ROWS);
		});
	});

	const moving = $derived(selected !== position.index);
	// A phase can't be cut shorter than the days already spent in it
	const spent = $derived(Math.max(1, day - position.since + 1));
	const wrongDays = $derived(
		position.length !== undefined &&
			(!/^[1-9]\d{0,3}$/.test(days) || Number(days) < spent)
	);
	const resized = $derived(position.length !== undefined && Number(days) !== position.length);

	function describe(index: number): string {
		const length = phaseLength(trial, recipe, index);
		const size = length === undefined ? 'until the trial ends' : `${length} days`;
		return index === position.index ? `Now, ${size}` : size[0].toUpperCase() + size.slice(1);
	}
</script>

<FullScreen
	bind:open
	title="Change phase"
	confirmLabel={moving ? `Move to phase ${selected + 1}` : 'Save'}
	canConfirm={moving || (resized && !wrongDays)}
	onconfirm={() => (moving ? moveToPhase(trial, selected) : setPhaseDays(trial, Number(days)))}
>
	<PagedList
		items={Array.from({ length: position.count }, (_, index) => index)}
		rows={ROWS}
		selected={(index) => index === selected}
		onselect={(index) => (selected = index)}
		bind:page
	>
		{#snippet item(index)}
			<span class="lines">
				<span class="main">Phase {index + 1}</span>
				<span class="sub">{describe(index)}</span>
			</span>
		{/snippet}
	</PagedList>
	{#if !moving && position.length !== undefined}
		<TouchField
			label={wrongDays
			? `Enter at least ${spent} ${spent === 1 ? 'day' : 'days'}`
			: 'Days in this phase'}
			inputmode="numeric"
			error={wrongDays}
			bind:value={days}
		/>
	{/if}
</FullScreen>
