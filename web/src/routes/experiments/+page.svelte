<script lang="ts">
	import { TextFieldOutlined, TextFieldOutlinedMultiline } from 'm3-svelte';
	import CreateAction from '#lib/components/CreateAction.svelte';
	import LinkTable from '#lib/components/LinkTable.svelte';
	import { experiments, trials } from '#lib/mock.ts';

	const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

	// Counted from the trials themselves, newest activity first
	const rows = experiments
		.map((exp) => {
			const own = trials.filter((trial) => trial.experimentId === exp.id);
			return {
				...exp,
				href: `/experiments/${exp.id}`,
				total: own.length,
				running: own.filter((trial) => trial.status === 'active').length,
				paused: own.filter((trial) => trial.status === 'paused').length
			};
		})
		.sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));

	let name = $state('');
	let description = $state('');
	let owner = $state('');
	const canCreate = $derived(name.trim() !== '');

	function resetForm() {
		name = '';
		description = '';
		owner = '';
	}
</script>

<div class="page">
	<header class="page-header">
		<h1 class="page-title">Experiments</h1>
		<!-- Creating only closes the dialog; nothing is saved yet -->
		<CreateAction label="New experiment" {canCreate} onopen={resetForm} oncreate={() => {}}>
			{#snippet children(submit)}
				<TextFieldOutlined label="Name" required bind:value={name} enter={submit} />
				<TextFieldOutlined label="Owner (optional)" bind:value={owner} enter={submit} />
				<TextFieldOutlinedMultiline label="Description (optional)" bind:value={description} />
			{/snippet}
		</CreateAction>
	</header>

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
						{#if exp.running > 0}{exp.running} running ·{/if}
						{exp.total} total
						{#if exp.paused > 0}
							· <span class="attention paused">{exp.paused} paused</span>
						{/if}
					{/if}
				</span>
				<span>
					<span class="cell-label">Updated</span>
					<time datetime={exp.lastUpdated}>
						{dateFormat.format(new Date(exp.lastUpdated))}
					</time>
				</span>
			{/snippet}
		</LinkTable>
	{/if}
</div>

<style>
	.page {
		width: 100%;
		/* Lets the columns respond to the space left beside the rail */
		container-type: inline-size;
	}

	.page-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0;
	}

	.empty {
		@apply --m3-body-large;
		color: var(--m3c-on-surface-variant);
	}

	.paused {
		white-space: nowrap;
	}

	@media (width < 600px) {
		/* Keeps the last row clear of the FAB */
		.page {
			padding-bottom: 5rem;
		}
	}
</style>
