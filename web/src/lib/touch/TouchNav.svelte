<script lang="ts">
	import { Icon } from 'm3-svelte';
	import iconHome from '@ktibow/iconset-material-symbols/home';
	import iconScience from '@ktibow/iconset-material-symbols/science';
	import iconMenuBook from '@ktibow/iconset-material-symbols/menu-book';
	import iconSettings from '@ktibow/iconset-material-symbols/settings';

	// The touchscreen's navigation: four large tiles that are always there
	let { path }: { path: string } = $props();

	const items = $derived([
		{ label: 'Home', href: '/', icon: iconHome, active: path === '/' },
		{
			label: 'Experiments',
			href: '/experiments',
			icon: iconScience,
			active: path.startsWith('/experiments')
		},
		{
			label: 'Recipes',
			href: '/recipes',
			icon: iconMenuBook,
			active: path.startsWith('/recipes')
		},
		{
			label: 'Settings',
			href: '/settings',
			icon: iconSettings,
			active: path.startsWith('/settings')
		}
	]);
</script>

<nav aria-label="Main">
	{#each items as item (item.href)}
		<a href={item.href} aria-current={item.active ? 'page' : undefined}>
			<span class="indicator"><Icon icon={item.icon} size={32} /></span>
			<span class="label">{item.label}</span>
		</a>
	{/each}
</nav>

<style>
	nav {
		display: grid;
		flex-shrink: 0;
		grid-template-rows: repeat(4, minmax(0, 1fr));
		width: 6rem;
		background: var(--m3c-surface-container);
	}

	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		color: var(--m3c-on-surface-variant);
		text-decoration: none;
		-webkit-tap-highlight-color: transparent;
	}

	.indicator {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 4.5rem;
		height: 3rem;
		border-radius: var(--m3-shape-full);
		color: var(--m3c-primary);
	}

	.label {
		@apply --m3-label-large;
		font-size: 0.8125rem;
	}

	[aria-current] {
		color: var(--m3c-on-surface);
	}

	[aria-current] .indicator {
		background: var(--m3c-secondary-container);
		color: var(--m3c-on-secondary-container);
	}

	a:active .indicator {
		background: color-mix(in srgb, var(--m3c-on-surface) 12%, transparent);
	}

	a:focus-visible {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: -3px;
	}
</style>
