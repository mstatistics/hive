<script lang="ts">
	import { getKiosk } from '#lib/kiosk.ts';
	import TouchRecipes from '#lib/touch/TouchRecipes.svelte';
	import { Button, Icon, Snackbar, snackbar } from 'm3-svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import iconUpload from '@ktibow/iconset-material-symbols/upload';
	import CreateButton from '#lib/components/CreateButton.svelte';
	import LinkTable from '#lib/components/LinkTable.svelte';
	import { recipes } from '#lib/mock.ts';
	import { recipeSummary } from '#lib/recipe-schedule.ts';

	const kiosk = getKiosk();

	const rows = recipes
		.map((recipe) => ({ ...recipe, href: `/recipes/${recipe.id}` }))
		.sort((a, b) => a.name.localeCompare(b.name));

	// There's no recipe file format yet

	function uploadRecipe() {
		snackbar("Uploading recipes isn't built yet");
	}
</script>

{#if kiosk.current}
	<TouchRecipes />
{:else}
	<div class="page">
		<header class="page-header">
			<h1 class="page-title">Recipes</h1>
			<div class="actions">
				<Button variant="tonal" iconType="left" onclick={uploadRecipe}>
					<Icon icon={iconUpload} />
					Upload
				</Button>
				<CreateButton label="New recipe" onclick={() => goto(resolve('/recipes/new'))} />
			</div>
		</header>

		{#if rows.length === 0}
			<p class="empty">No recipes yet</p>
		{:else}
			<LinkTable
				compact
				headings={['Name', 'Description', 'Owner', 'Schedule']}
				columns="14rem minmax(0, 1fr) 9rem 9rem"
				items={rows}
			>
				{#snippet cells(recipe)}
					<span class="name">{recipe.name}</span>
					<span class="description">{recipe.description}</span>
					<!-- The cell stays when empty to keep the columns aligned -->
					<span class="wrap" class:unset={!recipe.owner}>
						{#if recipe.owner}
							<span class="cell-label">Owner:</span>
							{recipe.owner}
						{/if}
					</span>
					<span>
						{recipeSummary(recipe)}
					</span>
				{/snippet}
			</LinkTable>
		{/if}
	</div>

	<div class="messages">
		<Snackbar />
	</div>
{/if}

<style>
	.page {
		width: 100%;
		/* Lets the content respond to the space left beside the rail */
		container-type: inline-size;
	}

	.page-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0;
	}

	.empty {
		@apply --m3-body-large;
		color: var(--m3c-on-surface-variant);
	}

	.actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	@media (width < 600px) {
		/* Keeps the last row and any message clear of the FAB */
		.page {
			padding-bottom: 5rem;
		}

		.messages {
			--m3v-bottom-offset: 4.5rem;
		}
	}
</style>
