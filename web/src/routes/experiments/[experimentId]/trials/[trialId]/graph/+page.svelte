<script lang="ts">
	import { getKiosk } from '#lib/kiosk.ts';
	import { trialsInScope } from '#lib/scope.ts';
	import TouchGraph from '#lib/touch/TouchGraph.svelte';
	import TouchNotFound from '#lib/touch/TouchNotFound.svelte';
	import type { PageProps } from './$types';

	// The touchscreen's graph screen. The website has its graph on the trial page.
	let { data }: PageProps = $props();
	const kiosk = getKiosk();
</script>

{#if !kiosk.current}
	<p>Page not found</p>
{:else if trialsInScope([data.trial], true).length > 0}
	{#key data.trial.id}
		<TouchGraph
			trials={[data.trial]}
			title={data.trial.name}
			back="/experiments/{data.experiment.id}/trials/{data.trial.id}"
			single
		/>
	{/key}
{:else}
	<TouchNotFound message="Trial not found" />
{/if}
