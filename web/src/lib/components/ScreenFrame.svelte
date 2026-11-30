<script lang="ts">
	import { untrack } from 'svelte';

	// The app in an 800x480 iframe. A real viewport of that size, so media queries,
	// viewport units and dialogs behave as they do on the touchscreen.
	let { url }: { url: { href: string } } = $props();

	// Read once: the page inside the frame, without `?frame`
	const src = untrack(() => {
		const inner = new URL(url.href);
		inner.searchParams.delete('frame');
		return inner.pathname + inner.search;
	});
</script>

<div class="backdrop">
	<!-- The root layout looks for data-screen-frame -->
	<iframe {src} title="800 by 480 preview" width="800" height="480" data-screen-frame></iframe>
</div>

<style>
	/* Scrolls when the window is smaller than the frame */
	.backdrop {
		display: flex;
		height: 100dvh;
		overflow: auto;
		background: var(--m3c-surface-container-highest);
	}

	iframe {
		flex-shrink: 0;
		/* Centers the frame without cutting off its start when it overflows */
		margin: auto;
		/* An outline, unlike a border, takes none of the 800x480 */
		border: 0;
		outline: 1px solid var(--m3c-outline);
	}
</style>
