<script lang="ts">
	import { getKiosk } from '#lib/kiosk.ts';
	import { trials } from '#lib/mock.ts';
	import { experimentInScope, trialsInScope } from '#lib/scope.ts';
	import TouchGraph from '#lib/touch/TouchGraph.svelte';
	import TouchNotFound from '#lib/touch/TouchNotFound.svelte';
	import type { PageProps } from './$types';

	// The touchscreen's graph screen. The website has its graphs on the experiment page.
	let { data }: PageProps = $props();
	const kiosk = getKiosk();

	const own = $derived(
		trialsInScope(trials, true)
			.filter((trial) => trial.experimentId === data.experiment.id)
			.sort((a, b) => b.startDate.localeCompare(a.startDate))
	);
</script>

{#if !kiosk.current}
	<p>Page not found</p>
{:else if experimentInScope(data.experiment, true)}
	{#key data.experiment.id}
		<TouchGraph trials={own} title={data.experiment.name} back="/experiments/{data.experiment.id}" />
	{/key}
{:else}
	<TouchNotFound message="Experiment not found" />
{/if}
