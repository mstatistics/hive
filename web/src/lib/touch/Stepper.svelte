<script lang="ts">
	import type { Snippet } from 'svelte';
	import iconMinus from '@ktibow/iconset-material-symbols/remove';
	import iconPlus from '@ktibow/iconset-material-symbols/add';
	import TouchButton from './TouchButton.svelte';

	// Large minus and plus buttons around a value. Holding one keeps stepping.
	let {
		name,
		onstep,
		children
	}: { name: string; onstep: (direction: -1 | 1) => void; children: Snippet } = $props();
</script>

<div class="stepper" role="group" aria-label={name}>
	<TouchButton icon={iconMinus} label="Lower {name}" holdRepeat onclick={() => onstep(-1)} />
	<div class="value">{@render children()}</div>
	<TouchButton icon={iconPlus} label="Raise {name}" holdRepeat onclick={() => onstep(1)} />
</div>

<style>
	.stepper {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
	}

	.value {
		display: grid;
		flex: 1;
		min-width: 0;
	}
</style>
