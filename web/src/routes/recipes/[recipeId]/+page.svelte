<script lang="ts">
	import { getKiosk } from '#lib/kiosk.ts';
	import RecipePage from '#lib/components/RecipePage.svelte';
	import TouchRecipeEditor from '#lib/touch/TouchRecipeEditor.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const kiosk = getKiosk();
</script>

<!-- The draft starts over for another recipe -->
{#key data.recipe.id}
	{#if kiosk.current}
		<TouchRecipeEditor recipe={data.recipe} />
	{:else}
		<RecipePage recipe={data.recipe} />
	{/if}
{/key}
