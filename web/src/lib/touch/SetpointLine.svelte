<script lang="ts">
	import iconChart from '@ktibow/iconset-material-symbols/show-chart';
	import iconOff from '@ktibow/iconset-material-symbols/power-settings-new';
	import { curveSummary, typedValue, type Channel, type ChannelType } from '#lib/recipe.ts';
	import PickerField from './PickerField.svelte';
	import TouchButton from './TouchButton.svelte';
	import TouchField from './TouchField.svelte';

	// One setpoint on one line: its all-day value, Off, and its curve over the day
	let {
		type,
		channel = $bindable(),
		oncurve
	}: { type: ChannelType; channel: Channel; oncurve: () => void } = $props();

	const only = $derived(channel.points[0]);
	const curve = $derived(channel.points.length > 1);
	const off = $derived(channel.points.every((point) => point.value === 0));

	// While typing, the field keeps the exact text, such as "22.". The keyboard's Done sends
	// "change", which ends that, so a mistake shows right away.
	let typing = $state<string>();
	const wrong = $derived(typing === undefined && channel.invalid !== undefined);
	// Off shows as a blank field, with its placeholder
	const text = $derived(
		typing ?? channel.invalid ?? (only && only.value !== 0 ? String(only.value) : '')
	);
	const name = $derived(type.unit ? `${type.label} (${type.unit})` : type.label);

	function enter(next: string) {
		typing = next;
		channel = typedValue(channel, next, type);
	}

	function turnOff() {
		typing = undefined;
		channel = { points: [] };
	}
</script>

<div class="line">
	<span class="swatch" style:background={type.color}></span>
	<div class="value" onfocusout={() => (typing = undefined)}>
		{#if curve}
			<!-- A curve has no single value, so this opens it -->
			<PickerField label={name} value={curveSummary(channel.points, type)} onclick={oncurve} />
		{:else}
			<TouchField
				label={wrong ? `${type.label}: enter ${type.min} to ${type.max}` : name}
				inputmode="decimal"
				placeholder="Off"
				error={wrong}
				bind:value={() => text, enter}
				onchange={() => (typing = undefined)}
			/>
		{/if}
	</div>
	<span class="button">
		<TouchButton
			variant="outlined"
			icon={iconOff}
			label="Turn {type.label} off"
			selected={off && !curve && channel.invalid === undefined}
			onclick={turnOff}
		/>
	</span>
	<span class="button">
		<TouchButton icon={iconChart} label="{type.label} over the day" onclick={oncurve} />
	</span>
</div>

<style>
	.line {
		display: grid;
		flex-shrink: 0;
		grid-template-columns: auto minmax(0, 1fr) 5rem 5rem;
		grid-template-rows: 5rem;
		align-items: stretch;
		gap: 0.75rem;
	}

	.swatch {
		align-self: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
	}

	.value,
	.button {
		display: grid;
		min-width: 0;
	}
</style>
