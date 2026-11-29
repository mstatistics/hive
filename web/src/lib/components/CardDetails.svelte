<script lang="ts">
	// Labelled facts on a card, one per line
	let { items }: { items: { label: string; value: string }[] } = $props();
</script>

<dl>
	{#each items as item (item.label)}
		<dt>{item.label}</dt>
		<dd>{item.value}</dd>
	{/each}
</dl>

<style>
	dl {
		@apply --m3-body-small;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.125rem 0.75rem;
		margin: 0.25rem 0 0;
	}

	dt {
		color: var(--m3c-on-surface-variant);
	}

	dd {
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
