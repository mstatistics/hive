<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	// A large text field. Tapping it opens the onscreen keyboard, which reads the label.
	let {
		label,
		value = $bindable(''),
		error = false,
		compact = false,
		...rest
	}: {
		label: string;
		value?: string;
		error?: boolean;
		// 64px instead of 80px, where height is short
		compact?: boolean;
	} & Omit<HTMLInputAttributes, 'value'> = $props();
</script>

<label class={['touch-field', { error, compact }]}>
	<span>{label}</span>
	<input autocomplete="off" bind:value aria-invalid={error || undefined} {...rest} />
</label>

<style>
	.touch-field {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		min-height: 5rem;
		border: 2px solid var(--m3c-outline-variant);
		border-radius: var(--m3-shape-medium);
		cursor: text;
	}

	.compact {
		min-height: 4rem;
	}

	.compact span {
		@apply --m3-label-medium;
		line-height: 1;
	}

	.compact input {
		min-height: 2.5rem;
	}

	.touch-field:focus-within {
		border-color: var(--m3c-primary);
	}

	.error {
		border-color: var(--m3c-error);
	}

	span {
		@apply --m3-label-large;
		padding-inline: 1rem;
		color: var(--m3c-on-surface-variant);
	}

	/* Fills the field, so a tap anywhere on it lands on the input */
	input {
		@apply --m3-title-large;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		min-height: 3rem;
		padding: 0 1rem;
		border: 0;
		outline: none;
		background: transparent;
		color: var(--m3c-on-surface);
		font-family: var(--m3-font);
		text-overflow: ellipsis;
	}

	input:focus-visible {
		outline: none;
		animation: none;
	}
</style>
