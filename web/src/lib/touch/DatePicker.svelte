<script lang="ts">
	import iconPrevious from '@ktibow/iconset-material-symbols/chevron-left';
	import iconNext from '@ktibow/iconset-material-symbols/chevron-right';
	import FullScreen from './FullScreen.svelte';
	import TouchButton from './TouchButton.svelte';

	// A month of large days. Dates are YYYY-MM-DD, worked out in UTC so no time zone can
	// shift them.
	let {
		open = $bindable(false),
		title,
		value = $bindable('')
	}: { open?: boolean; title: string; value?: string } = $props();

	const monthName = new Intl.DateTimeFormat('en-GB', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const dayName = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
	const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

	// The first of the month on show
	let month = $state(new Date(0));

	// Opens on the chosen date's month
	$effect.pre(() => {
		if (!open) return;
		const start = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value) : new Date();
		month = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
	});

	const move = (by: number) =>
		(month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + by, 1)));

	const days = $derived.by(() => {
		const year = month.getUTCFullYear();
		const index = month.getUTCMonth();
		const count = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
		return Array.from({ length: count }, (_, day) => {
			const date = new Date(Date.UTC(year, index, day + 1));
			return { number: day + 1, iso: date.toISOString().slice(0, 10), name: dayName.format(date) };
		});
	});
	// Monday is the first column
	const offset = $derived((month.getUTCDay() + 6) % 7);
</script>

<FullScreen bind:open {title}>
	{#snippet heading()}
		<TouchButton icon={iconPrevious} label="Previous month" onclick={() => move(-1)} />
		<h2 aria-live="polite">{monthName.format(month)}</h2>
		<TouchButton icon={iconNext} label="Next month" onclick={() => move(1)} />
	{/snippet}
	<div class="weekdays" aria-hidden="true">
		{#each weekdays as weekday (weekday)}
			<span>{weekday}</span>
		{/each}
	</div>
	<div class="days">
		{#each days as day (day.iso)}
			<button
				type="button"
				class:on={day.iso === value}
				style:grid-column-start={day.number === 1 ? offset + 1 : undefined}
				aria-label={day.name}
				aria-pressed={day.iso === value}
				onclick={() => {
					value = day.iso;
					open = false;
				}}
			>
				{day.number}
			</button>
		{/each}
	</div>
</FullScreen>

<style>
	h2 {
		@apply --m3-title-large;
		min-width: 12rem;
		margin: 0;
		text-align: center;
	}

	.weekdays,
	.days {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
	}

	.weekdays {
		@apply --m3-label-large;
		flex-shrink: 0;
		color: var(--m3c-on-surface-variant);
		text-align: center;
		line-height: 1.25rem;
	}

	/* Six rows, which any month fits */
	.days {
		flex: 1;
		grid-template-rows: repeat(6, minmax(0, 1fr));
		min-height: 0;
		/* The weekday names sit right against the days */
		margin-top: -0.75rem;
		margin-bottom: -0.5rem;
	}

	button {
		@apply --m3-title-large;
		min-height: 0;
		padding: 0;
		border: 0;
		border-radius: var(--m3-shape-large);
		background: transparent;
		color: var(--m3c-on-surface);
		font-family: var(--m3-font);
		cursor: pointer;
	}

	button:active {
		background: color-mix(in srgb, var(--m3c-on-surface) 12%, transparent);
	}

	button:focus-visible {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: -3px;
	}

	.on {
		background: var(--m3c-primary);
		color: var(--m3c-on-primary);
	}
</style>
