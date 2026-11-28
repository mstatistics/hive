<script lang="ts" generics="Item extends { id: string; href: string }">
	import type { Snippet } from 'svelte';

	// A list of full-row links. Columns when wide, stacked when narrow, based on the width of
	// the nearest container. Cells can use these classes:
	//   primary, with name and description inside: both in the first column
	//   name, description: also usable as cells of their own
	//   wrap: text that may break anywhere
	//   unset: an empty cell, which keeps columns aligned and is hidden when stacked
	//   cell-label: names a value when stacked. Hidden when wide, but still read aloud.
	//   attention: something that needs a look
	let {
		headings,
		columns,
		items,
		cells,
		compact = false
	}: {
		headings: string[];
		// grid-template-columns when wide
		columns: string;
		items: Item[];
		cells: Snippet<[Item]>;
		// Shorter rows, for cells that are one line each. The description wraps instead of
		// being cut off.
		compact?: boolean;
	} = $props();
</script>

<div class="table" class:compact style:--table-columns={columns}>
	<div class="columns column-headings" aria-hidden="true">
		{#each headings as heading (heading)}
			<span>{heading}</span>
		{/each}
	</div>
	<ul>
		{#each items as item (item.id)}
			<li>
				<a class="columns row" href={item.href}>
					{@render cells(item)}
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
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
		grid-template-columns: var(--table-columns);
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

	/* Still at least 48px, so rows are easy to tap */
	.compact .row {
		min-height: 3rem;
		padding-block: 0.5rem;
	}

	.compact .row :global(.description) {
		white-space: normal;
	}

	.row :global(.primary) {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.row :global(.name) {
		@apply --m3-body-large;
		color: var(--m3c-on-surface);
		overflow-wrap: anywhere;
	}

	.row :global(.description) {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.row :global(.wrap) {
		overflow-wrap: anywhere;
	}

	.row :global(.attention) {
		color: var(--m3c-error);
		white-space: nowrap;
	}

	/* The column heading covers this visually, but screen readers still need it */
	.row :global(.cell-label) {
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

		.row :global(.unset) {
			display: none;
		}

		.row :global(.cell-label) {
			position: static;
			width: auto;
			height: auto;
			clip-path: none;
		}
	}
</style>
