<script lang="ts">
	import { Button, Icon } from 'm3-svelte';
	import iconArrowBack from '@ktibow/iconset-material-symbols/arrow-back';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import RecipeEditor from '#lib/components/RecipeEditor.svelte';
	import { getKiosk } from '#lib/kiosk.ts';
	import { RecipeDraft } from '#lib/recipe-draft.svelte.ts';
	import TouchRecipeEditor from '#lib/touch/TouchRecipeEditor.svelte';

	const kiosk = getKiosk();
	const draft = new RecipeDraft();

	function save() {
		const recipeId = draft.save();
		goto(resolve('/recipes/[recipeId]', { recipeId }));
	}
</script>

{#if kiosk.current}
	<TouchRecipeEditor />
{:else}
	<div class="page">
		<div class="back">
			<Button variant="text" iconType="left" href={resolve('/recipes')}>
				<Icon icon={iconArrowBack} />
				Recipes
			</Button>
		</div>

		<h1 class="page-title">New recipe</h1>

		<RecipeEditor {draft} />

		<div class="save">
			<span class="problem" aria-live="polite">{draft.problem}</span>
			<Button variant="text" href={resolve('/recipes')}>Cancel</Button>
			<Button disabled={draft.problem !== ''} onclick={save}>Save recipe</Button>
		</div>
	</div>
{/if}

<style>
	.page {
		width: 100%;
		max-width: 52rem;
		container-type: inline-size;
		padding-bottom: 2rem;
	}

	/* Offsets the button padding so its icon lines up with the title */
	.back {
		margin: -0.5rem 0 0.5rem -1rem;
	}

	.page-title {
		@apply --m3-display-small;
		margin: 0 0 1.5rem;
	}

	.save {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	.problem {
		@apply --m3-body-medium;
		margin-right: auto;
		color: var(--m3c-on-surface-variant);
	}
</style>
