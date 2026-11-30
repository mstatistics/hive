<script lang="ts">
	import { page } from '$app/state';
	import { getKiosk } from '#lib/kiosk.ts';
	import TouchNotFound from '#lib/touch/TouchNotFound.svelte';

	const kiosk = getKiosk();
</script>

{#if kiosk.current}
	<TouchNotFound
		message={page.status === 404 ? 'Page not found' : (page.error?.message ?? 'Something went wrong')}
	/>
{:else}
	<!-- The same as SvelteKit's own error page -->
	<h1>{page.status}</h1>
	<p>{page.error?.message}</p>
{/if}
