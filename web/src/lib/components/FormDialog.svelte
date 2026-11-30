<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button, Dialog } from 'm3-svelte';

	// A dialog holding a short form or notice. Full screen on small screens, or always with
	// fullScreen.
	let {
		open = $bindable(false),
		headline,
		confirmLabel,
		canSubmit = true,
		fullScreen = false,
		onsubmit,
		children
	}: {
		open?: boolean;
		headline: string;
		// Leave out for a dialog with nothing to submit, which only has a Done button
		confirmLabel?: string;
		canSubmit?: boolean;
		fullScreen?: boolean;
		onsubmit?: () => void;
		// The form fields. Call the argument to submit, e.g. on Enter.
		children: Snippet<[() => void]>;
	} = $props();

	// Closing returns focus to the button that opened the dialog, and the same Enter press
	// would then click it, reopening the dialog
	function holdEnter(event: KeyboardEvent) {
		if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
	}

	function submit() {
		if (!canSubmit) return;
		onsubmit?.();
		open = false;
	}
</script>

<Dialog
	{headline}
	role="dialog"
	data-form-dialog
	data-full-screen={fullScreen ? '' : undefined}
	bind:open
>
	<div class="fields" role="presentation" onkeydown={holdEnter}>
		{@render children(submit)}
	</div>
	{#snippet buttons()}
		{#if confirmLabel}
			<Button variant="text" onclick={() => (open = false)}>Cancel</Button>
			<Button variant="text" disabled={!canSubmit} onclick={submit}>{confirmLabel}</Button>
		{:else}
			<Button variant="text" onclick={() => (open = false)}>Done</Button>
		{/if}
	{/snippet}
</Dialog>

<style>
	.fields {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		/* Sized against the viewport: a percentage would collapse to the dialog's minimum */
		width: min(24rem, 100vw - 6rem);
		padding-top: 0.5rem;
		/* Matches the dialog so the field labels blend in */
		--m3v-background: var(--m3c-surface-container-high);
	}

	/* The extra attributes and classes outrank the component's styles */
	:global(dialog.m3-container[data-form-dialog][data-full-screen]) {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		max-width: 100%;
		max-height: 100%;
		border-radius: 0;
	}

	:global(dialog.m3-container[data-form-dialog][data-full-screen] > .content) {
		display: flex;
		flex-direction: column;
		flex: 1;
	}

	:global(dialog[data-full-screen]) .fields {
		flex: 1;
		width: 100%;
	}

	@media (width < 600px) {
		/* Full-screen dialog on small screens. The extra class outranks the component's styles. */
		:global(dialog.m3-container[data-form-dialog]) {
			box-sizing: border-box;
			width: 100%;
			height: 100%;
			max-width: 100%;
			max-height: 100%;
			border-radius: 0;
		}

		:global(dialog.m3-container[data-form-dialog] > .content) {
			flex: 1;
		}

		.fields {
			width: 100%;
		}
	}
</style>
