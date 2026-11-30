<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Card } from 'm3-svelte';

	// A photo and details as one card, linked when given an href. Fills its container. The details can use the
	// "name" and "line" classes, plus "attention" for anything that needs a look. A wide card
	// puts the photo beside the details when its size container has room.
	let {
		href,
		image,
		placeholder,
		wide = false,
		children
	}: {
		href?: string;
		image?: string;
		placeholder: string;
		wide?: boolean;
		children: Snippet;
	} = $props();
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	class={['media-card', { wide, linked: href }]}
	{href}
>
	<Card variant="filled" data-media-card>
		<span class="art">
			{#if image}
				<img src={image} alt="" loading="lazy" />
			{:else}
				<span class="placeholder">{placeholder}</span>
			{/if}
		</span>
		<span class="info">
			{@render children()}
		</span>
	</Card>
</svelte:element>

<style>
	.media-card {
		position: relative;
		display: grid;
		height: 100%;
		border-radius: var(--m3-card-shape);
		text-decoration: none;
		color: var(--m3c-on-surface);
		transition: box-shadow var(--m3-easing-fast);
	}

	/* The photo runs to the card's edges */
	.media-card > :global(.m3-container) {
		padding: 0;
		overflow: hidden;
	}

	/* State layer over the whole card, photo included */
	.media-card::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: var(--m3c-on-surface);
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--m3-easing-fast);
	}

	@media (hover: hover) {
		.linked:hover {
			box-shadow: var(--m3-elevation-1);
		}

		.linked:hover::after {
			opacity: 0.08;
		}
	}

	.linked:focus-visible::after,
	.linked:active::after {
		opacity: 0.12;
	}

	.media-card:focus-visible {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: 2px;
	}

	.art {
		display: flex;
		align-items: center;
		justify-content: center;
		aspect-ratio: 26 / 17;
		background: var(--m3c-surface-container);
		overflow: hidden;
		flex-shrink: 0;
	}

	.art img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.placeholder {
		@apply --m3-body-small;
		color: var(--m3c-on-surface-variant);
	}

	.info {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		padding: 0.75rem 1rem 1rem;
		min-width: 0;
	}

	.info :global(:is(.name, .line)) {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.info :global(.name) {
		@apply --m3-title-medium;
	}

	.info :global(.line) {
		@apply --m3-body-small;
		color: var(--m3c-on-surface-variant);
	}

	.info :global(.line.attention),
	.info :global(.line .attention) {
		color: var(--m3c-error);
	}

	@container (width >= 560px) {
		.wide > :global(.m3-container) {
			flex-direction: row;
		}

		/* The photo's shape sets the height, unless the details need more */
		.wide .art {
			position: relative;
			flex: 3 1 0;
			min-width: 0;
		}

		/* Out of flow, so a tall photo fills the space without stretching the card */
		.wide .art img {
			position: absolute;
			inset: 0;
		}

		.wide .info {
			flex: 2 1 0;
			justify-content: center;
			padding: 1rem 1.25rem;
		}

		.wide .info :global(.name) {
			@apply --m3-headline-small;
		}
	}
</style>
