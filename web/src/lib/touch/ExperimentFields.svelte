<script lang="ts">
	import TouchField from './TouchField.svelte';
	import TouchTextBox from './TouchTextBox.svelte';

	// An experiment's name, owner and description, for creating it and for its details
	let {
		name = $bindable(),
		owner = $bindable(),
		description = $bindable()
	}: { name: string; owner: string; description: string } = $props();
</script>

<div class="row">
	<TouchField label="Name" bind:value={name} />
	<TouchField label="Owner (optional)" bind:value={owner} />
</div>
<TouchTextBox label="Description (optional)" bind:value={description} />

<style>
	.row {
		display: grid;
		flex-shrink: 0;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
	}
</style>
