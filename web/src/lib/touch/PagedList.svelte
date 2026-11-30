<script lang="ts" generics="Item">
	import type { Snippet } from 'svelte';
	import iconUp from '@ktibow/iconset-material-symbols/keyboard-arrow-up';
	import iconDown from '@ktibow/iconset-material-symbols/keyboard-arrow-down';
	import TouchButton from './TouchButton.svelte';

	// A list that pages instead of scrolling. It fills its container, with a fixed number of
	// rows, and shows big page buttons beside it when there's more than one page.
	let {
		items,
		rows,
		columns = 1,
		item: content,
		href,
		onselect,
		disabled,
		selected,
		empty = 'Nothing here yet',
		page = $bindable(0)
	}: {
		items: Item[];
		// Rows and columns on one page
		rows: number;
		columns?: number;
		item: Snippet<[Item]>;
		// Each item is a link, a button, or neither
		href?: (item: Item) => string;
		onselect?: (item: Item) => void;
		disabled?: (item: Item) => boolean;
		selected?: (item: Item) => boolean;
		empty?: string;
		page?: number;
	} = $props();

	const size = $derived(rows * columns);
	const pages = $derived(Math.max(1, Math.ceil(items.length / size)));
	// Stays in range when items go away
	const current = $derived(Math.min(page, pages - 1));
	const shown = $derived(items.slice(current * size, (current + 1) * size));
</script>

{#if items.length === 0}
	<p class="empty">{empty}</p>
{:else}
	<div class="paged">
		<ul style:--rows={rows} style:--columns={columns} class:tiles={columns > 1}>
			{#each shown as entry, index (index)}
				<li>
					{#if href}
						<a class="entry" href={href(entry)}>{@render content(entry)}</a>
					{:else if onselect}
						<button
							type="button"
							class={['entry', { on: selected?.(entry) }]}
							aria-pressed={selected?.(entry)}
							disabled={disabled?.(entry)}
							onclick={() => onselect(entry)}
						>
							{@render content(entry)}
						</button>
					{:else}
						<div class="entry">{@render content(entry)}</div>
					{/if}
				</li>
			{/each}
		</ul>
		{#if pages > 1}
			<nav aria-label="Pages">
				<TouchButton
					icon={iconUp}
					label="Previous page"
					disabled={current === 0}
					onclick={() => (page = current - 1)}
				/>
				<span aria-live="polite">{current + 1} / {pages}</span>
				<TouchButton
					icon={iconDown}
					label="Next page"
					disabled={current === pages - 1}
					onclick={() => (page = current + 1)}
				/>
			</nav>
		{/if}
	</div>
{/if}

<style>
	.paged {
		display: flex;
		flex: 1;
		gap: 0.75rem;
		min-height: 0;
	}

	ul {
		display: grid;
		flex: 1;
		grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tiles {
		gap: 0.5rem;
	}

	li {
		display: grid;
		min-width: 0;
		min-height: 0;
	}

	ul:not(.tiles) li + li {
		border-top: 1px solid var(--m3c-outline-variant);
	}

	/* Rows are one line over another, clipped rather than wrapped */
	.entry {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 1rem;
		min-width: 0;
		min-height: 0;
		padding: 0 0.75rem;
		overflow: hidden;
		border: 0;
		border-radius: var(--m3-shape-medium);
		background: transparent;
		color: var(--m3c-on-surface);
		font-family: var(--m3-font);
		text-align: start;
		text-decoration: none;
	}

	a.entry,
	button.entry {
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.tiles .entry {
		background: var(--m3c-surface-container);
	}

	a.entry:active,
	button.entry:active:not(:disabled) {
		background: color-mix(in srgb, var(--m3c-on-surface) 12%, var(--m3c-surface));
	}

	.entry.on {
		background: var(--m3c-secondary-container);
		color: var(--m3c-on-secondary-container);
	}

	.entry:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.entry:focus-visible {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: -3px;
	}

	/* For the item snippets: a main line, a line under it, and parts that fill the row */
	.entry :global(.lines) {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.entry :global(:is(.main, .sub)) {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.entry :global(.main) {
		@apply --m3-title-large;
	}

	.entry :global(.sub) {
		@apply --m3-body-large;
		color: var(--m3c-on-surface-variant);
	}

	.entry :global(.attention) {
		color: var(--m3c-error);
	}

	nav {
		@apply --m3-title-medium;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		width: 4rem;
		font-variant-numeric: tabular-nums;
	}

	.empty {
		@apply --m3-title-large;
		margin: 0;
		color: var(--m3c-on-surface-variant);
	}
</style>
