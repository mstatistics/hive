<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { Icon } from 'm3-svelte';
	import type iconBack from '@ktibow/iconset-material-symbols/arrow-back';

	// A button sized for fingers: at least 64px each way. m3-svelte only has 56px and 96px.
	// With an icon and no content, give it a label.
	let {
		variant = 'tonal',
		icon,
		label,
		href,
		selected,
		holdRepeat = false,
		onclick,
		children,
		...rest
	}: {
		variant?: 'filled' | 'tonal' | 'outlined' | 'text';
		icon?: typeof iconBack;
		// The accessible name, for a button showing only an icon
		label?: string;
		href?: string;
		// Makes it a toggle
		selected?: boolean;
		// Repeats while held, as for stepping through values
		holdRepeat?: boolean;
		onclick?: () => void;
		children?: Snippet;
	} & Omit<HTMLButtonAttributes, 'onclick' | 'children'> = $props();

	let timer: ReturnType<typeof setTimeout> | undefined;
	let repeated = false;

	function stop() {
		clearTimeout(timer);
		timer = undefined;
	}

	function hold(event: PointerEvent) {
		if (!holdRepeat || event.button !== 0) return;
		repeated = false;
		const again = (delay: number) => {
			timer = setTimeout(() => {
				repeated = true;
				onclick?.();
				again(90);
			}, delay);
		};
		stop();
		again(450);
	}

	// The click that ends a hold doesn't count as another step
	function click() {
		if (repeated) repeated = false;
		else onclick?.();
	}

	$effect(() => stop);
</script>

<svelte:window onpointerup={stop} onpointercancel={stop} />

{#snippet content()}
	{#if icon}
		<Icon {icon} size={28} />
	{/if}
	{@render children?.()}
{/snippet}

{#if href !== undefined}
	<a class={['touch-button', variant, { round: !children }]} {href} aria-label={label}>
		{@render content()}
	</a>
{:else}
	<button
		type="button"
		class={['touch-button', variant, { round: !children, on: selected }]}
		aria-label={label}
		aria-pressed={selected}
		onclick={click}
		onpointerdown={hold}
		onpointerleave={stop}
		oncontextmenu={(event) => event.preventDefault()}
		{...rest}
	>
		{@render content()}
	</button>
{/if}

<style>
	.touch-button {
		--fill: transparent;
		--ink: var(--m3c-primary);
		@apply --m3-title-medium;
		box-sizing: border-box;
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 4rem;
		min-height: 4rem;
		padding: 0 1.25rem;
		border: 2px solid transparent;
		border-radius: var(--m3-shape-large);
		background: var(--fill);
		color: var(--ink);
		font-family: var(--m3-font);
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.round {
		padding: 0;
	}

	.filled {
		--fill: var(--m3c-primary);
		--ink: var(--m3c-on-primary);
	}

	.tonal {
		--fill: var(--m3c-secondary-container);
		--ink: var(--m3c-on-secondary-container);
	}

	.outlined {
		--ink: var(--m3c-on-surface-variant);
		border-color: var(--m3c-outline-variant);
	}

	.on {
		--fill: var(--m3c-primary);
		--ink: var(--m3c-on-primary);
		border-color: transparent;
	}

	.touch-button:active:not(:disabled) {
		background: color-mix(in srgb, var(--ink) 12%, var(--fill));
	}

	.touch-button:focus-visible {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: -3px;
	}

	.touch-button:disabled {
		border-color: transparent;
		background: color-mix(in srgb, var(--m3c-on-surface) 8%, transparent);
		color: color-mix(in srgb, var(--m3c-on-surface) 38%, transparent);
		cursor: default;
	}
</style>
