<script lang="ts">
	import { tick } from 'svelte';
	import iconUp from '@ktibow/iconset-material-symbols/keyboard-arrow-up';
	import iconDown from '@ktibow/iconset-material-symbols/keyboard-arrow-down';
	import TouchButton from './TouchButton.svelte';

	// A box for longer text, filling the height it's given. Text that doesn't fit is paged
	// with buttons. Tapping the text opens the onscreen keyboard.
	let { label, value = $bindable('') }: { label: string; value?: string } = $props();

	// Matches the line height in the styles
	const LINE = 32;

	let space = $state(0);
	let width = $state(0);
	let box = $state<HTMLTextAreaElement>();
	let page = $state(0);
	let pages = $state(1);

	// Whole lines only, so none is ever half shown
	const height = $derived(Math.max(1, Math.floor(space / LINE)) * LINE);
	const top = () => Math.min(page * height, box!.scrollHeight - box!.clientHeight);

	$effect(() => {
		void [value, height, width];
		tick().then(() => {
			if (!box) return;
			pages = Math.max(1, Math.ceil((box.scrollHeight - 1) / height));
			page = 0;
			box.scrollTop = 0;
		});
	});

	function turn(by: number) {
		page += by;
		box!.scrollTop = top();
	}

	// The browser moves the text to show the cursor, such as after the keyboard closes
	function hold() {
		if (box && Math.abs(box.scrollTop - top()) > 1) box.scrollTop = top();
	}
</script>

<div class="text-box">
	<label>
		<span>{label}</span>
		<div class="space" bind:clientHeight={space}>
			<textarea
				autocomplete="off"
				bind:this={box}
				bind:value
				bind:clientWidth={width}
				style:height="{height}px"
				onscroll={hold}
			></textarea>
		</div>
	</label>
	{#if pages > 1}
		<nav aria-label="Pages of {label}">
			<TouchButton
				icon={iconUp}
				label="Previous page"
				disabled={page === 0}
				onclick={() => turn(-1)}
			/>
			<span aria-live="polite">{page + 1} / {pages}</span>
			<TouchButton
				icon={iconDown}
				label="Next page"
				disabled={page >= pages - 1}
				onclick={() => turn(1)}
			/>
		</nav>
	{/if}
</div>

<style>
	/* A plain filled box rather than an outlined field, which suits several lines */
	.text-box {
		display: flex;
		flex: 1;
		gap: 0.75rem;
		min-height: 0;
		padding: 0.5rem 0.5rem 0.5rem 1rem;
		border-radius: var(--m3-shape-medium);
		background: var(--m3c-surface-container);
	}

	label {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
		cursor: text;
	}

	label span {
		@apply --m3-label-large;
		color: var(--m3c-on-surface-variant);
	}

	.space {
		flex: 1;
		min-height: 0;
	}

	textarea {
		@apply --m3-title-large;
		display: block;
		box-sizing: border-box;
		width: 100%;
		margin: 0;
		padding: 0;
		overflow: hidden;
		border: 0;
		outline: none;
		resize: none;
		background: transparent;
		color: var(--m3c-on-surface);
		font-family: var(--m3-font);
		line-height: 32px;
		overflow-wrap: anywhere;
	}

	textarea:focus-visible {
		outline: none;
		animation: none;
	}

	nav {
		@apply --m3-title-medium;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
	}
</style>
