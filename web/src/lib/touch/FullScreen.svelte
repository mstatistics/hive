<script lang="ts">
	import type { Snippet } from 'svelte';
	import TouchButton from './TouchButton.svelte';

	// A screen that covers everything, for forms and pickers. Mount it with open false and
	// set open to show it. Pickers opened from one sit on top of it.
	let {
		open = $bindable(false),
		title,
		cancelLabel = 'Cancel',
		confirmLabel,
		canConfirm = true,
		onconfirm,
		heading,
		children
	}: {
		open?: boolean;
		title: string;
		cancelLabel?: string;
		// Leave out for a screen with nothing to confirm
		confirmLabel?: string;
		canConfirm?: boolean;
		onconfirm?: () => void;
		// Replaces the title, for controls in the header
		heading?: Snippet;
		children: Snippet;
	} = $props();

	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});

	function confirm() {
		if (!canConfirm) return;
		onconfirm?.();
		open = false;
	}
</script>

<dialog bind:this={dialog} closedby="closerequest" aria-label={title} onclose={() => (open = false)}>
	<!-- Contents only exist while open, so they start fresh each time -->
	{#if open}
		<header>
			<TouchButton variant="text" onclick={() => (open = false)}>{cancelLabel}</TouchButton>
			<div class="heading">
				{#if heading}
					{@render heading()}
				{:else}
					<h2>{title}</h2>
				{/if}
			</div>
			{#if confirmLabel}
				<TouchButton variant="filled" disabled={!canConfirm} onclick={confirm}>
					{confirmLabel}
				</TouchButton>
			{/if}
		</header>
		<div class="body">
			{@render children()}
		</div>
	{/if}
</dialog>

<style>
	dialog {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		max-width: 100%;
		max-height: 100%;
		margin: 0;
		padding: 0.25rem 1rem 0.25rem;
		overflow: hidden;
		border: 0;
		background: var(--m3c-surface);
		color: var(--m3c-on-surface);
		--m3v-background: var(--m3c-surface);
	}

	dialog[open] {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	header {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.75rem;
		height: 4rem;
	}

	.heading {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		min-width: 0;
	}

	h2 {
		@apply --m3-headline-small;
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
		padding-bottom: 0.5rem;
	}
</style>
