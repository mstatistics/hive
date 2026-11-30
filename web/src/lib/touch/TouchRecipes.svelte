<script lang="ts">
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import { recipes } from '#lib/mock.ts';
	import { recipeSummary } from '#lib/recipe-schedule.ts';
	import PagedList from './PagedList.svelte';
	import Screen from './Screen.svelte';
	import TouchButton from './TouchButton.svelte';

	// Uploading is left out until recipes can be read from a flash drive
	const rows = [...recipes].sort((a, b) => a.name.localeCompare(b.name));
</script>

<Screen title="Recipes">
	{#snippet actions()}
		<TouchButton variant="filled" icon={iconAdd} href="/recipes/new">New recipe</TouchButton>
	{/snippet}
	<PagedList items={rows} rows={5} href={(row) => `/recipes/${row.id}`} empty="No recipes yet">
		{#snippet item(recipe)}
			<span class="lines">
				<span class="main">{recipe.name}</span>
				<span class="sub">
					{recipeSummary(recipe)}{recipe.owner ? `, by ${recipe.owner}` : ''}
				</span>
			</span>
		{/snippet}
	</PagedList>
</Screen>
