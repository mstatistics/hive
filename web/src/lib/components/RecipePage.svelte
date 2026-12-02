<script lang="ts">
	import { Button, Icon } from 'm3-svelte';
	import iconArrowBack from '@ktibow/iconset-material-symbols/arrow-back';
	import { resolve } from '$app/paths';
	import FormDialog from '#lib/components/FormDialog.svelte';
	import RecipeEditor from '#lib/components/RecipeEditor.svelte';
	import RecipeTrialAction from '#lib/components/RecipeTrialAction.svelte';
	import RecipeUsage from '#lib/components/RecipeUsage.svelte';
	import { guardUnsaved } from '#lib/leave-guard.svelte.ts';
	import { changes } from '#lib/lifecycle.svelte.ts';
	import type { Recipe } from '#lib/mock.ts';
	import { RecipeDraft } from '#lib/recipe-draft.svelte.ts';
	import { runningUses } from '#lib/recipe-usage.ts';

	// The website's page for one recipe: where it's been used, then the builder. The route
	// draws it again for another recipe.
	let { recipe }: { recipe: Recipe } = $props();

	// svelte-ignore state_referenced_locally
	const draft = new RecipeDraft(recipe);
	const leaving = guardUnsaved(() => draft.dirty);

	// The saved name, which follows each save
	// svelte-ignore state_referenced_locally
	let title = $state(recipe.name);
	// Trials that saving would affect
	const running = $derived.by(() => {
		void changes.count;
		void title;
		return runningUses(recipe, false).map((trial) => trial.name);
	});

	function save() {
		draft.save();
		title = recipe.name;
		changes.count++;
	}
</script>

<div class="page">
	<div class="back">
		<Button variant="text" iconType="left" href={resolve('/recipes')}>
			<Icon icon={iconArrowBack} />
			Recipes
		</Button>
	</div>

	<header class="page-header">
		<h1 class="page-title">{title}</h1>
		<div class={['actions', { unsaved: draft.dirty }]}>
			<RecipeTrialAction {recipe} unsaved={draft.dirty} />
		</div>
	</header>

	<section class="usage" aria-labelledby="usage-heading">
		<h2 class="section-heading" id="usage-heading">Usage history</h2>
		<RecipeUsage {recipe} />
	</section>

	<!-- The save bar stays at the bottom of the window while the builder is in view -->
	<div>
		<RecipeEditor {draft} />

		{#if draft.dirty}
			<div class="save">
				<div class="notes" aria-live="polite">
					{#if draft.problem}
						<span>{draft.problem}</span>
					{:else if running.length > 0}
						<span>Running now: {running.join(', ')}</span>
					{/if}
				</div>
				<Button variant="text" onclick={() => draft.discard()}>Discard</Button>
				<Button disabled={draft.problem !== ''} onclick={save}>Save changes</Button>
			</div>
		{/if}
	</div>
</div>

<FormDialog
	bind:open={() => leaving.asking, (open) => !open && leaving.stay()}
	headline="Discard changes?"
	confirmLabel="Discard"
	onsubmit={() => leaving.discard()}
>
	<p class="question">Your changes to {title} aren't saved.</p>
</FormDialog>

<style>
	.page {
		width: 100%;
		max-width: 52rem;
		container-type: inline-size;
	}

	/* Offsets the button padding so its icon lines up with the title */
	.back {
		margin: -0.5rem 0 0.5rem -1rem;
	}

	.page-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1.5rem;
	}

	.page-title {
		@apply --m3-display-small;
		min-width: 0;
		margin: 0;
		overflow-wrap: anywhere;
	}

	.save {
		position: sticky;
		/* Flush with the bottom of the window, over the page's padding */
		bottom: -2rem;
		z-index: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem;
		padding-block: 0.75rem;
		border-top: 1px solid var(--m3c-outline-variant);
		background: var(--m3c-surface);
	}

	.notes {
		@apply --m3-body-medium;
		flex: 1 1 12rem;
		min-width: 0;
		color: var(--m3c-on-surface-variant);
		overflow-wrap: anywhere;
	}

	.usage {
		margin-bottom: 2rem;
	}

	.section-heading {
		@apply --m3-title-large;
		margin: 0 0 0.75rem;
	}

	.question {
		@apply --m3-body-large;
		margin: 0;
		overflow-wrap: anywhere;
	}

	/* A smaller title on phones, so long words aren't split */
	@container (width < 400px) {
		.page-title {
			@apply --m3-headline-medium;
		}
	}

	@media (width < 600px) {
		/* Keeps the end of the page clear of the FAB */
		.page {
			padding-bottom: 5rem;
		}

		/* The save bar takes the FAB's place */
		.unsaved :global(.fab) {
			display: none;
		}
	}
</style>
