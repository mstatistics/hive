<script lang="ts">
	import LinkTable from '#lib/components/LinkTable.svelte';
	import { experimentRows, formatActivity } from '#lib/experiments.ts';

	// Every experiment, as shown on the Experiments page and Home. It needs a size
	// container around it, so its columns respond to the space left beside the rail.
	const rows = experimentRows(false);
</script>

{#if rows.length === 0}
	<p class="empty">No experiments yet</p>
{:else}
	<LinkTable
		headings={['Name', 'Owner', 'Trials', 'Last activity']}
		columns="minmax(0, 1fr) 9rem 14rem 7rem"
		items={rows}
	>
		{#snippet cells(exp)}
			<span class="primary">
				<span class="name">{exp.name}</span>
				<span class="description">{exp.description}</span>
			</span>
			<!-- The cell stays when empty to keep the columns aligned -->
			<span class="wrap" class:unset={!exp.owner}>
				{#if exp.owner}
					<span class="cell-label">Owner:</span>
					{exp.owner}
				{/if}
			</span>
			<span>
				{#if exp.total === 0}
					No trials yet
				{:else}
					{#if exp.running > 0}{exp.running} running,{/if}
					{exp.total} total{#if exp.paused > 0},
						<span class="attention paused">{exp.paused} paused</span>
					{/if}
				{/if}
			</span>
			<span>
				<span class="cell-label">Updated</span>
				<time datetime={exp.lastUpdated}>
					{formatActivity(exp.lastUpdated)}
				</time>
			</span>
		{/snippet}
	</LinkTable>
{/if}

<style>
	.empty {
		@apply --m3-body-large;
		color: var(--m3c-on-surface-variant);
	}

	.paused {
		white-space: nowrap;
	}
</style>
