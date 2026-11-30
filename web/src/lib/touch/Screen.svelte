<script lang="ts">
	import type { Snippet } from 'svelte';
	import iconBack from '@ktibow/iconset-material-symbols/arrow-back';
	import TouchButton from './TouchButton.svelte';

	// One touchscreen screen: a header, and a body that fills the rest without scrolling
	let {
		title,
		back,
		onback,
		backLabel = 'Back',
		actions,
		children
	}: {
		title: string;
		// Where Back goes, as a link or a function
		back?: string;
		onback?: () => void;
		backLabel?: string;
		actions?: Snippet;
		children: Snippet;
	} = $props();
</script>

<div class="screen">
	<header>
		{#if back !== undefined || onback}
			<TouchButton variant="text" icon={iconBack} label={backLabel} href={back} onclick={onback} />
		{/if}
		<h1>{title}</h1>
		{@render actions?.()}
	</header>
	<div class="body">
		{@render children()}
	</div>
</div>

<style>
	.screen {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		height: 100%;
		padding: 1rem;
		overflow: hidden;
	}

	header {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.5rem;
		height: 4rem;
	}

	h1 {
		@apply --m3-headline-medium;
		flex: 1;
		min-width: 0;
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.75rem;
		min-height: 0;
	}
</style>
