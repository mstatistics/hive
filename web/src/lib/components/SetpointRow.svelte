<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button, Icon, TextFieldOutlined } from 'm3-svelte';
	import iconShowChart from '@ktibow/iconset-material-symbols/show-chart';
	import DayCurveEditor from '#lib/components/DayCurveEditor.svelte';
	import {
		formatAmount,
		isOff,
		parseValue,
		type Channel,
		type ChannelType,
		type Point
	} from '#lib/recipe.ts';

	// One setpoint in a phase: a single all-day value, with its 24-hour graph on request
	let {
		type,
		channel = $bindable(),
		open,
		ontoggle,
		references,
		extra
	}: {
		type: ChannelType;
		channel: Channel;
		open: boolean;
		ontoggle: () => void;
		references?: { type: ChannelType; points: Point[] }[];
		// An extra action, such as removing an added setpoint
		extra?: Snippet;
	} = $props();

	const id = $props.id();
	// While typing, the field keeps the exact text, such as "22."
	let typing = $state<string>();
	const only = $derived(channel.points[0]);
	// Not while typing: the "2" on the way to "22" isn't a mistake yet
	const wrong = $derived(typing === undefined && channel.invalid !== undefined);
	// Off shows as a blank field, with its placeholder
	const text = $derived(
		typing ?? channel.invalid ?? (only && only.value !== 0 ? String(only.value) : '')
	);

	// A single value holds all day. Blank or 0 turns the setpoint off.
	function enterValue(next: string) {
		typing = next;
		if (next.trim() === '') {
			channel = { points: [] };
			return;
		}
		const value = parseValue(next, type);
		if (value === undefined) channel = { points: channel.points, invalid: next };
		else channel = { points: value === 0 ? [] : [{ minute: only?.minute ?? 0, value }] };
	}

	const summary = $derived.by(() => {
		if (isOff(channel.points)) return `Off · ${channel.points.length} points`;
		const values = channel.points.map((p) => p.value);
		const low = Math.min(...values);
		const high = Math.max(...values);
		const range = low === high ? formatAmount(low, type) : `${low} to ${formatAmount(high, type)}`;
		return `${range} · ${values.length} points`;
	});
</script>

<div class="setpoint">
	<div class="row">
		<span class="label">
			<span class="swatch" style:background={type.color}></span>
			{type.label}
		</span>
		<div class="value">
			<!-- Same width either way, so the buttons after it stay put -->
			<div class="slot">
				{#if channel.points.length > 1}
					<span class="summary">{summary}</span>
				{:else}
					<div class="field" onfocusout={() => (typing = undefined)}>
						<TextFieldOutlined
							label="{type.label} ({type.unit})"
							inputmode="decimal"
							placeholder="Off"
							error={wrong}
							bind:value={() => text, enterValue}
						/>
					</div>
				{/if}
			</div>
			<Button
				variant={open ? 'tonal' : 'text'}
				iconType="full"
				title="{open ? 'Hide' : 'Show'} {type.label} graph"
				aria-label="{type.label} graph"
				aria-expanded={open}
				aria-controls="{id}-graph"
				onclick={ontoggle}
			>
				<Icon icon={iconShowChart} />
			</Button>
			{@render extra?.()}
			{#if wrong && channel.points.length <= 1}
				<span class="problem">Enter {type.min} to {type.max}</span>
			{/if}
		</div>
	</div>
	<div id="{id}-graph">
		{#if open}
			<div class="graph">
				<DayCurveEditor {type} bind:channel {references} />
			</div>
		{/if}
	</div>
</div>

<style>
	.row {
		display: grid;
		grid-template-columns: 8rem minmax(0, 1fr);
		grid-template-areas: 'label value';
		align-items: center;
		gap: 0.25rem 1rem;
		min-height: 4.5rem;
	}

	.label {
		@apply --m3-body-large;
		grid-area: label;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.swatch {
		flex-shrink: 0;
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 50%;
	}

	.value {
		grid-area: value;
		flex-wrap: wrap;
		display: flex;
		align-items: center;
		gap: 0.25rem;
		/* The height of the field, so the graph below doesn't jump when a summary replaces it */
		min-height: 3.5rem;
		min-width: 0;
	}

	.slot {
		display: grid;
		align-items: center;
		/* Takes what the buttons leave, so they stay on the same line */
		flex: 1 1 0;
		max-width: 15rem;
		min-width: 0;
		margin-right: 0.5rem;
	}

	.field {
		display: grid;
		min-width: 0;
	}

	/* Lets the field shrink on narrow screens */
	.field > :global(.m3-container) {
		min-width: 0;
	}

	/* The label stays on the border, leaving room for the "Off" placeholder */
	.field :global(input ~ label) {
		@apply --m3-body-small;
		top: 0;
	}

	.problem {
		@apply --m3-body-medium;
		margin-left: 0.5rem;
		color: var(--m3c-error);
	}

	.summary {
		@apply --m3-body-large;
		font-variant-numeric: tabular-nums;
	}

	.graph {
		padding: 0.25rem 0 1rem;
	}

	@container (width < 600px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas:
				'label'
				'value';
			/* Room for the field's label, which sits on its top border */
			row-gap: 0.75rem;
			padding-bottom: 0.5rem;
		}
	}
</style>
