<script lang="ts">
	import iconAdd from '@ktibow/iconset-material-symbols/add';
	import { recipes } from '#lib/mock.ts';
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
				{#if recipe.description}
					<span class="sub">{recipe.description}</span>
				{/if}
			</span>
			<!-- Beside the lines, so a long description can't cut it off -->
			{#if recipe.owner}
				<span class="owner">{recipe.owner}</span>
			{/if}
		{/snippet}
	</PagedList>
</Screen>

<style>
	.owner {
		@apply --m3-body-large;
		flex-shrink: 0;
		max-width: 12rem;
		overflow: hidden;
		color: var(--m3c-on-surface-variant);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
