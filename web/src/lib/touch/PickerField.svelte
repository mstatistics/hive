<script lang="ts">
	// A field that opens a full-screen picker, looking like TouchField
	let {
		label,
		value,
		placeholder = 'Choose',
		compact = false,
		onclick
	}: {
		label: string;
		value: string;
		placeholder?: string;
		// 64px instead of 80px, where height is short
		compact?: boolean;
		onclick: () => void;
	} = $props();
</script>

<button type="button" class={{ compact }} aria-haspopup="dialog" {onclick}>
	<span class="label">{label}</span>
	<span class="value" class:unset={!value}>{value || placeholder}</span>
</button>

<style>
	button {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		min-height: 5rem;
		padding: 0 1rem;
		border: 2px solid var(--m3c-outline-variant);
		border-radius: var(--m3-shape-medium);
		background: transparent;
		color: var(--m3c-on-surface);
		font-family: var(--m3-font);
		text-align: start;
		cursor: pointer;
	}

	.compact {
		min-height: 4rem;
	}

	.compact .label {
		@apply --m3-label-medium;
		line-height: 1;
	}

	button:active {
		background: color-mix(in srgb, var(--m3c-on-surface) 12%, transparent);
	}

	button:focus-visible {
		outline: 3px solid var(--m3c-secondary);
	}

	.label {
		@apply --m3-label-large;
		color: var(--m3c-on-surface-variant);
	}

	.value {
		@apply --m3-title-large;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.unset {
		color: var(--m3c-on-surface-variant);
	}
</style>
