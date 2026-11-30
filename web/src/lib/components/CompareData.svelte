<script lang="ts">
	import { Button, Chip, Icon, Menu, MenuItem } from 'm3-svelte';
	import iconCheck from '@ktibow/iconset-material-symbols/check';
	import iconDownload from '@ktibow/iconset-material-symbols/download';
	import iconSave from '@ktibow/iconset-material-symbols/save';
	import iconTune from '@ktibow/iconset-material-symbols/tune';
	import TimeSeriesChart from './TimeSeriesChart.svelte';
	import {
		Compare,
		MAX_TRIALS,
		alignments,
		downloadFile,
		fileName,
		ranges
	} from '#lib/compare.svelte.ts';
	import type { Trial } from '#lib/mock.ts';
	import { metrics } from '#lib/metrics.ts';

	// The trials of one experiment, in display order. A single trial's page passes just that
	// one, which leaves nothing to pick. The touchscreen has its own graph screen.
	let {
		trials,
		title,
		single = false
	}: { trials: Trial[]; title: string; single?: boolean } = $props();

	const id = $props.id();
	const view = new Compare(() => trials);
	let advanced = $state(false);

	const canPair = $derived(view.visibleMetrics.length > 1);

	// Advanced settings that aren't the default, so closing them doesn't hide their effect
	const changed = $derived(
		[
			view.xMode === 'date' ? 'Aligned by date' : '',
			view.range === 'all' ? '' : view.rangeLabel,
			view.paired ? '' : 'Separate graphs'
		]
			.filter(Boolean)
			.join(', ')
	);

	let menu = $state<HTMLDivElement>();
	const saveChoices = [
		{ label: 'Download graph', run: () => downloadImage() },
		{
			label: 'Download CSV',
			run: () => downloadFile(view.csv(true), fileName(title, 'csv'))
		}
	];

	function choose(run: () => void) {
		menu?.hidePopover();
		run();
	}

	// Chart components by key, for drawing them into an image
	const drawn: Record<string, ReturnType<typeof TimeSeriesChart> | undefined> = $state({});
	let container = $state<HTMLDivElement>();
	let imageFailed = $state(false);

	async function downloadImage() {
		const image = await view.image(
			title,
			(key) => (width, height, ratio) => drawn[key]?.toCanvas(width, height, ratio),
			container!
		);
		imageFailed = !image;
		if (image) downloadFile(image, fileName(title, 'png'));
	}
</script>

<div class="compare" bind:this={container}>
	<div class="picker">
		{#if !single}
			<div class="filter trials" role="group" aria-labelledby="{id}-trials">
				<span class="filter-label" id="{id}-trials">Trials</span>
				<div class="trial-groups">
					{#each view.trialGroups as group (group.label)}
						<div class="chips" role="group" aria-label={group.label}>
							{#each group.trials as trial (trial.id)}
								{@const on = trial.id in view.selection}
								<!-- A selected chip shows its line color, which makes the chips the legend -->
								<Chip
									variant="general"
									selected={on}
									aria-pressed={on}
									disabled={!on && view.full}
									onclick={() => view.toggleTrial(trial.id)}
								>
									<span class="trial-chip">
										{#if on}
											<span class="key" style:background="var(--series-{view.selection[trial.id]})"></span>
										{/if}
										{trial.name}
									</span>
								</Chip>
							{/each}
						</div>
					{/each}
				</div>
				{#if view.full && trials.length > MAX_TRIALS}
					<p class="hint">
						Up to {MAX_TRIALS} trials can be compared at once. Deselect one to add another.
					</p>
				{/if}
			</div>
		{/if}

		<div class="side">
			<div class="side-row">
				<div class="filter" role="group" aria-labelledby="{id}-metrics">
					<span class="filter-label" id="{id}-metrics">Measurements</span>
					<div class="chips">
						{#each metrics as metric (metric.key)}
							{@const on = view.shownMetrics.includes(metric.key)}
							<Chip
								variant="general"
								selected={on}
								icon={on ? iconCheck : undefined}
								aria-pressed={on}
								onclick={() => view.toggleMetric(metric.key)}
							>
								{metric.label}
							</Chip>
						{/each}
					</div>
				</div>
				<div class="tools">
					<Button variant="text" disabled={!view.hasGraph} onclick={() => view.zoomReset++}>
						Reset zoom
					</Button>
					<!-- The menu is placed against this -->
					<span class="save-anchor" style:anchor-name="--{id}-save">
						<Button
							variant="text"
							iconType="full"
							title="Save"
							aria-label="Save"
							aria-haspopup="true"
							disabled={!view.hasGraph}
							popovertarget="{id}-save-menu"
						>
							<Icon icon={iconSave} />
						</Button>
					</span>
					<!-- A popover closes on Escape or a click outside it -->
					<div
						class="save-menu"
						id="{id}-save-menu"
						popover="auto"
						style:position-anchor="--{id}-save"
						bind:this={menu}
					>
						<Menu>
							{#each saveChoices as choice (choice.label)}
								<MenuItem icon={iconDownload} onclick={() => choose(choice.run)}>
									{choice.label}
								</MenuItem>
							{/each}
						</Menu>
					</div>
					<Button
						variant={advanced ? 'tonal' : 'text'}
						iconType="full"
						title="Advanced options"
						aria-label="Advanced options"
						aria-expanded={advanced}
						aria-controls="{id}-advanced"
						onclick={() => (advanced = !advanced)}
					>
						<Icon icon={iconTune} />
					</Button>
				</div>
			</div>
			{#if !advanced && changed}
				<span class="changed">{changed}</span>
			{/if}
		</div>
	</div>

	<!-- Empty, and so hidden, until the options are opened -->
	<div class="options" id="{id}-advanced">
		{#if advanced}
			<div class="filter" role="group" aria-labelledby="{id}-axis">
				<span class="filter-label" id="{id}-axis">Align by</span>
				<div class="chips">
					{#each alignments as option (option.value)}
						<Chip
							variant="general"
							selected={view.xMode === option.value}
							aria-pressed={view.xMode === option.value}
							onclick={() => (view.xMode = option.value)}
						>
							{option.label}
						</Chip>
					{/each}
				</div>
			</div>

			<div class="filter" role="group" aria-labelledby="{id}-range">
				<span class="filter-label" id="{id}-range">
					Show {view.xMode === 'day' ? 'first' : 'last'}
				</span>
				<div class="chips">
					{#each ranges[view.xMode] as option (option.value)}
						<Chip
							variant="general"
							selected={view.range === option.value}
							aria-pressed={view.range === option.value}
							onclick={() => view.setRange(option.value)}
						>
							{option.short}
						</Chip>
					{/each}
				</div>
			</div>

			<div class="filter" role="group" aria-labelledby="{id}-layout">
				<span class="filter-label" id="{id}-layout">Layout</span>
				<div class="chips">
					<!-- Needs a second measurement to share the chart with -->
					<Chip
						variant="general"
						selected={view.paired && canPair}
						aria-pressed={view.paired && canPair}
						disabled={!canPair}
						onclick={() => (view.paired = true)}
					>
						Two per graph
					</Chip>
					<Chip
						variant="general"
						selected={!view.paired || !canPair}
						aria-pressed={!view.paired || !canPair}
						onclick={() => (view.paired = false)}
					>
						Separate
					</Chip>
				</div>
			</div>
		{/if}
	</div>

	{#if imageFailed}
		<p class="failed" role="alert">The image couldn't be created</p>
	{/if}

	{#if view.selected.length === 0}
		<p class="empty">Select a trial to see its data</p>
	{:else if view.visibleMetrics.length === 0}
		<p class="empty">Select a measurement to see its data</p>
	{:else if view.hasData}
		<div class="charts">
			{#each view.charts as chart (chart.key)}
				<TimeSeriesChart
					bind:this={drawn[chart.key]}
					measures={chart.measures}
					series={chart.series}
					xMode={view.xMode}
					group="{id}-charts"
				/>
			{/each}
		</div>
	{:else}
		<p class="empty">No readings in this range</p>
	{/if}
</div>

<style>
	.compare {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.filter {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.filter-label {
		@apply --m3-label-large;
		color: var(--m3c-on-surface-variant);
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.trial-groups {
		display: flex;
		flex-direction: column;
		/* Wider than the gap between wrapped chips, so the two groups read apart */
		gap: 1rem;
	}

	.compare {
		container-type: inline-size;
	}

	.picker {
		display: flex;
		align-items: flex-start;
		gap: 1.25rem 3rem;
	}

	/* Takes its natural width when there's room, and wraps when there isn't */
	.trials {
		flex: 0 1 auto;
		min-width: 0;
	}

	.side {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		flex: none;
	}

	.side-row {
		display: flex;
		align-items: flex-end;
		gap: 0.75rem;
	}

	.options {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 2rem;
	}

	.options:empty {
		display: none;
	}

	/* Centers the 40px buttons on the 32px chips */
	.tools {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		margin-block: -0.25rem;
	}

	.save-anchor {
		display: flex;
	}

	/* Below the button, lined up with its right edge, and flipped where that doesn't fit */
	.save-menu {
		position: fixed;
		inset: auto;
		margin: 0;
		padding: 0;
		border: none;
		/* Room for the menu's shadow, which the popover would clip */
		overflow: visible;
		background: transparent;
		position-area: bottom span-left;
		position-try-fallbacks:
			flip-block,
			flip-inline,
			flip-block flip-inline;
	}

	.save-menu:popover-open {
		display: grid;
	}

	@container (width < 900px) {
		.picker {
			flex-direction: column;
		}

		.side {
			flex: auto;
		}

		.side-row {
			flex-wrap: wrap;
		}
	}

	.changed {
		@apply --m3-body-medium;
		color: var(--m3c-on-surface-variant);
	}

	.hint {
		@apply --m3-body-small;
		margin: 0;
		color: var(--m3c-on-surface-variant);
	}

	.empty {
		@apply --m3-body-large;
		color: var(--m3c-on-surface-variant);
	}

	.trial-chip {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.key {
		width: 1rem;
		height: 0.25rem;
		border-radius: 0.125rem;
		flex-shrink: 0;
	}

	.failed {
		@apply --m3-body-medium;
		margin: 0;
		color: var(--m3c-error);
	}

	.charts {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}
</style>
