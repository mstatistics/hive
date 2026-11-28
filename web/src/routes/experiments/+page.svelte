<script lang="ts">
	import {
		Button,
		Dialog,
		FAB,
		Icon,
		TextFieldOutlined,
		TextFieldOutlinedMultiline
	} from 'm3-svelte';
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import { experiments, trials } from '#lib/mock.ts';

	const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

	// Counted from the trials themselves, newest activity first
	const rows = experiments
		.map((exp) => {
			const own = trials.filter((trial) => trial.experimentId === exp.id);
			return {
				...exp,
				total: own.length,
				running: own.filter((trial) => trial.status === 'active').length,
				paused: own.filter((trial) => trial.status === 'paused').length
			};
		})
		.sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));

	let createOpen = $state(false);
	let name = $state('');
	let description = $state('');
	let owner = $state('');
	const canCreate = $derived(name.trim() !== '');

	function submit() {
		if (canCreate) createOpen = false;
	}

	function openCreate() {
		name = '';
		description = '';
		owner = '';
		createOpen = true;
	}
</script>

<div class="page">
	<header class="page-header">
		<h1 class="page-title">Experiments</h1>
		<div class="header-action">
			<Button iconType="left" onclick={openCreate}>
				<Icon icon={iconAdd} />
				New experiment
			</Button>
		</div>
	</header>

	{#if rows.length === 0}
		<p class="empty">No experiments yet</p>
	{:else}
		<div class="table">
			<div class="columns column-headings" aria-hidden="true">
				<span>Name</span>
				<span>Owner</span>
				<span>Trials</span>
				<span>Last activity</span>
			</div>
			<ul>
				{#each rows as exp (exp.id)}
					<li>
						<a class="columns row" href="/experiments/{exp.id}">
							<span class="primary">
								<span class="name">{exp.name}</span>
								<span class="description">{exp.description}</span>
							</span>
							<!-- The cell stays when empty to keep the columns aligned -->
							<span class="owner" class:unset={!exp.owner}>
								{#if exp.owner}
									<span class="cell-label">Owner:</span>
									{exp.owner}
								{/if}
							</span>
							<span class="trials">
								{#if exp.total === 0}
									No trials yet
								{:else}
									{#if exp.running > 0}{exp.running} running ·{/if}
									{exp.total} total
									{#if exp.paused > 0}
										· <span class="paused">{exp.paused} paused</span>
									{/if}
								{/if}
							</span>
							<span class="activity">
								<span class="cell-label">Updated</span>
								<time datetime={exp.lastUpdated}>
									{dateFormat.format(new Date(exp.lastUpdated))}
								</time>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<div class="fab">
		<FAB icon={iconAdd} aria-label="New experiment" title="New experiment" onclick={openCreate} />
	</div>
</div>

<!-- Submitting only closes the dialog; nothing is saved yet -->
<Dialog headline="New experiment" role="dialog" data-create-experiment bind:open={createOpen}>
	<div class="fields">
		<TextFieldOutlined label="Name" required bind:value={name} enter={submit} />
		<TextFieldOutlined label="Owner (optional)" bind:value={owner} enter={submit} />
		<TextFieldOutlinedMultiline label="Description (optional)" bind:value={description} />
	</div>
	{#snippet buttons()}
		<Button variant="text" onclick={() => (createOpen = false)}>Cancel</Button>
		<Button variant="text" disabled={!canCreate} onclick={submit}>
			Create
		</Button>
	{/snippet}
</Dialog>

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

	/* Offsets the row padding so text stays aligned with the page title */
	.table {
		margin-inline: -1rem;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: relative;
	}

	li + li::before {
		content: '';
		position: absolute;
		top: 0;
		inset-inline: 1rem;
		border-top: 1px solid var(--m3c-outline-variant);
	}

	.columns {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 9rem 14rem 7rem;
		align-items: center;
		gap: 1.5rem;
		padding-inline: 1rem;
	}

	.column-headings {
		@apply --m3-label-medium;
		padding-bottom: 0.5rem;
		border-bottom: 1px solid var(--m3c-outline-variant);
		margin-inline: 1rem;
		padding-inline: 0;
		color: var(--m3c-on-surface-variant);
	}

	.row {
		@apply --m3-body-medium;
		min-height: 4.5rem;
		padding-block: 0.75rem;
		box-sizing: border-box;
		border-radius: var(--m3-shape-medium);
		text-decoration: none;
		color: var(--m3c-on-surface-variant);
		transition: background-color var(--m3-easing-fast);
	}

	@media (hover: hover) {
		.row:hover {
			background-color: color-mix(in srgb, var(--m3c-on-surface) 8%, transparent);
		}
	}

	.row:focus-visible,
	.row:active {
		background-color: color-mix(in srgb, var(--m3c-on-surface) 12%, transparent);
	}

	.row:focus-visible {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: -3px;
	}

	.primary {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.name {
		@apply --m3-body-large;
		color: var(--m3c-on-surface);
		overflow-wrap: anywhere;
	}

	.description {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.owner {
		overflow-wrap: anywhere;
	}

	.paused {
		color: var(--m3c-error);
		white-space: nowrap;
	}

	/* The column heading covers this visually, but screen readers still need it */
	.cell-label {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@container (width < 800px) {
		.column-headings {
			display: none;
		}

		.row {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			gap: 0.125rem;
		}

		.owner.unset {
			display: none;
		}

		.cell-label {
			position: static;
			width: auto;
			height: auto;
			clip-path: none;
		}
	}

	.fields {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		width: min(24rem, 100%);
		padding-top: 0.5rem;
		/* Matches the dialog so the field labels blend in */
		--m3v-background: var(--m3c-surface-container-high);
	}

	.fab {
		display: none;
	}

	@media (width < 600px) {
		.header-action {
			display: none;
		}

		.fab {
			display: block;
			position: fixed;
			inset-block-end: 1rem;
			inset-inline-end: 1rem;
		}

		/* Keeps the last row clear of the FAB */
		.page {
			padding-bottom: 5rem;
		}

		/* Full-screen dialog on small screens */
		:global(dialog[data-create-experiment]) {
			box-sizing: border-box;
			width: 100%;
			height: 100%;
			max-width: 100%;
			max-height: 100%;
			border-radius: 0;
		}

		:global(dialog[data-create-experiment] > .content) {
			flex: 1;
		}

		.fields {
			width: 100%;
		}
	}
</style>
