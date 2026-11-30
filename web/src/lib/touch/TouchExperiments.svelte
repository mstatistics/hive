<script lang="ts">
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import { experimentRows, formatActivity } from '#lib/experiments.ts';
	import ExperimentFields from './ExperimentFields.svelte';
	import FullScreen from './FullScreen.svelte';
	import PagedList from './PagedList.svelte';
	import Screen from './Screen.svelte';
	import TouchButton from './TouchButton.svelte';

	const rows = experimentRows(true);

	let creating = $state(false);
	let name = $state('');
	let owner = $state('');
	let description = $state('');

	function startCreating() {
		name = owner = description = '';
		creating = true;
	}
</script>

<Screen title="Experiments">
	{#snippet actions()}
		<TouchButton variant="filled" icon={iconAdd} onclick={startCreating}>
			New experiment
		</TouchButton>
	{/snippet}
	<PagedList items={rows} rows={5} href={(row) => row.href} empty="No experiments yet">
		{#snippet item(row)}
			<span class="lines">
				<span class="main">{row.name}</span>
				<span class="sub">
					{#if row.total === 0}
						No trials yet,
					{:else}
						{#if row.running > 0}{row.running} running,{/if}
						{row.total} total,
						{#if row.paused > 0}<span class="attention">{row.paused} paused,</span>{/if}
					{/if}
					updated {formatActivity(row.lastUpdated)}
				</span>
			</span>
		{/snippet}
	</PagedList>
</Screen>

<!-- Creating only closes the screen; nothing is saved yet -->
<FullScreen
	bind:open={creating}
	title="New experiment"
	confirmLabel="Create"
	canConfirm={name.trim() !== ''}
>
	<ExperimentFields bind:name bind:owner bind:description />
</FullScreen>
