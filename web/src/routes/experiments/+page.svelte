<script lang="ts">
	import { getKiosk } from '#lib/kiosk.ts';
	import TouchExperiments from '#lib/touch/TouchExperiments.svelte';
	import { TextFieldOutlined, TextFieldOutlinedMultiline } from 'm3-svelte';
	import CreateAction from '#lib/components/CreateAction.svelte';
	import ExperimentList from '#lib/components/ExperimentList.svelte';

	const kiosk = getKiosk();

	let name = $state('');
	let description = $state('');
	let owner = $state('');
	const canCreate = $derived(name.trim() !== '');

	function resetForm() {
		name = '';
		description = '';
		owner = '';
	}
</script>

{#if kiosk.current}
	<TouchExperiments />
{:else}
	<div class="page">
		<header class="page-header">
			<h1 class="page-title">Experiments</h1>
			<!-- Creating only closes the dialog; nothing is saved yet -->
			<CreateAction label="New experiment" {canCreate} onopen={resetForm} oncreate={() => {}}>
				{#snippet children(submit)}
					<TextFieldOutlined label="Name" required bind:value={name} enter={submit} />
					<TextFieldOutlined label="Owner (optional)" bind:value={owner} enter={submit} />
					<TextFieldOutlinedMultiline label="Description (optional)" bind:value={description} />
				{/snippet}
			</CreateAction>
		</header>

		<ExperimentList />
	</div>
{/if}

<style>
	.page {
		width: 100%;
		/* Lets the columns respond to the space left beside the rail */
		container-type: inline-size;
	}

	.page-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0;
	}

	@media (width < 600px) {
		/* Keeps the last row clear of the FAB */
		.page {
			padding-bottom: 5rem;
		}
	}
</style>
