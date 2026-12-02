<script lang="ts">
	import LinkTable from '#lib/components/LinkTable.svelte';
	import { changes } from '#lib/lifecycle.svelte.ts';
	import type { Recipe } from '#lib/mock.ts';
	import { recipeUses, useStatus } from '#lib/recipe-usage.ts';
	import { formatDate } from '#lib/trials.ts';

	// Every trial that has run a recipe
	let { recipe }: { recipe: Recipe } = $props();

	const rows = $derived.by(() => {
		// Changes to trials and recipes change the sample data, which isn't reactive by itself
		void changes.count;
		return recipeUses(recipe, false).map((trial) => ({
			...trial,
			href: `/experiments/${trial.experimentId}/trials/${trial.id}`,
			state: useStatus(trial, recipe)
		}));
	});
</script>

{#if rows.length === 0}
	<p class="empty">No trials have used this recipe</p>
{:else}
	<LinkTable
		compact
		headings={['Trial', 'Experiment', 'Device', 'Started', 'Status']}
		columns="minmax(0, 1.2fr) minmax(0, 1.2fr) minmax(0, 1fr) 7rem minmax(0, 1fr)"
		items={rows}
	>
		{#snippet cells(trial)}
			<span class="name">{trial.name}</span>
			<span class="wrap">
				<span class="cell-label">Experiment:</span>
				{trial.experimentName}
			</span>
			<span class="wrap">
				<span class="cell-label">Device:</span>
				{trial.deviceName}
			</span>
			<span>
				<span class="cell-label">Started:</span>
				{formatDate(trial.startedAt)}
			</span>
			<span class="wrap">
				<span class={{ attention: trial.state.attention }}>{trial.state.text}</span>
			</span>
		{/snippet}
	</LinkTable>
{/if}

<style>
	.empty {
		@apply --m3-body-large;
		margin: 0;
		color: var(--m3c-on-surface-variant);
	}
</style>
