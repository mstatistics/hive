<script lang="ts" module>
	export interface Stat {
		label: string;
		value: string;
		// A smaller second line, such as the time under a date
		detail?: string;
		// Out of date, so it shouldn't look current
		stale?: boolean;
	}
</script>

<script lang="ts">
	// Values called out on a card. 'row' keeps them on one line; 'grid' wraps them in columns.
	let { stats, layout = 'row' }: { stats: Stat[]; layout?: 'row' | 'grid' } = $props();
</script>

<span class="stats {layout}">
	{#each stats as stat (stat.label)}
		<span class="stat" class:stale={stat.stale}>
			<span class="label">{stat.label}</span>
			<span class="value">{stat.value}</span>
			{#if stat.detail}
				<span class="detail">{stat.detail}</span>
			{/if}
		</span>
	{/each}
</span>

<style>
	.stats {
		display: grid;
		gap: 0.5rem 1rem;
		margin-top: 0.75rem;
	}

	/* Wraps when the card is narrow, so dates are never cut off */
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
	}

	.grid {
		grid-template-columns: repeat(auto-fill, minmax(5.25rem, 1fr));
	}

	.stat {
		display: flex;
		flex-direction: column;
	}

	.label {
		@apply --m3-label-small;
		color: var(--m3c-on-surface-variant);
	}

	.value {
		@apply --m3-title-medium;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.detail {
		@apply --m3-body-small;
		color: var(--m3c-on-surface-variant);
		font-variant-numeric: tabular-nums;
	}

	.stale .value {
		color: var(--m3c-on-surface-variant);
		font-weight: 400;
	}
</style>
