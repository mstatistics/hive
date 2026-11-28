<script lang="ts">
	import { NavigationRail, NavigationRailItem, Button, Icon } from 'm3-svelte';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import '@fontsource-variable/google-sans-flex';
	import '../app.css';

	import iconHome from '@ktibow/iconset-material-symbols/home';
	import iconScience from '@ktibow/iconset-material-symbols/science';
	import iconMenuBook from '@ktibow/iconset-material-symbols/menu-book';
	import iconDevicesOther from '@ktibow/iconset-material-symbols/devices-other';
	import iconPerson from '@ktibow/iconset-material-symbols/person';
	import iconSettings from '@ktibow/iconset-material-symbols/settings';
	import iconSwitchAccount from '@ktibow/iconset-material-symbols/switch-account';
	// import favicon from '$lib/assets/favicon.svg';
	import { currentOrg } from '#lib/mock.ts';

	let { children }: LayoutProps = $props();

	let railOpen = $state(false);
	const path = $derived(page.url.pathname);
</script>

<svelte:head>
	<title>Hive · Greenhouse</title>
	<!-- <link rel="icon" href={favicon} /> -->
</svelte:head>

<div class="app-shell">
	<NavigationRail collapse bind:open={railOpen} iconType="full">
		{#snippet fab(isOpen)}
			<div class="org-panel" class:open={isOpen}>
				<div class="org-badge">{currentOrg.initials}</div>
				<div class="org-info" inert={!isOpen}>
					<span class="org-name">{currentOrg.name}</span>
					<div class="org-actions">
						<Button
							variant="text"
							iconType="full"
							title="Organization settings"
							aria-label="Organization settings"
							onclick={() => {}}
						>
							<Icon icon={iconSettings} />
						</Button>
						<Button
							variant="text"
							iconType="full"
							title="Switch organization"
							aria-label="Switch organization"
							onclick={() => {}}
						>
							<Icon icon={iconSwitchAccount} />
						</Button>
					</div>
				</div>
			</div>
		{/snippet}

		<NavigationRailItem
			label="Home"
			title="Home"
			icon={iconHome}
			active={path === '/'}
			href="/"
		/>
		<NavigationRailItem
			label="Experiments"
			title="Experiments"
			icon={iconScience}
			active={path.startsWith('/experiments')}
			href="/experiments"
		/>
		<NavigationRailItem
			label="Recipes"
			title="Recipes"
			icon={iconMenuBook}
			active={path.startsWith('/recipes')}
			href="/recipes"
		/>
		<NavigationRailItem
			label="Devices"
			title="Devices"
			icon={iconDevicesOther}
			active={path.startsWith('/devices')}
			href="/devices"
		/>

		<div class="rail-bottom">
			<NavigationRailItem
				label="Account"
				title="Account"
				icon={iconPerson}
				active={false}
				href="/account"
			/>
		</div>
	</NavigationRail>

	<main class="main-content">
		{@render children()}
	</main>
</div>

<style>
	.app-shell {
		display: flex;
		height: 100dvh;
		overflow: hidden;
		background: var(--m3c-surface-container);
	}

	.main-content {
		flex: 1;
		overflow-y: auto;
		padding: 2rem 2.5rem;
		background: var(--m3c-surface);
	}

	/*
	 * Tighter rail edges than the m3-svelte defaults (44px top, 56px bottom). The gap under the
	 * org panel scales with viewport height: 32px from 900px tall, 0 at 500px and below.
	 */
	:global(.app-shell > .m3-container > .rail.icon) {
		padding-block: 1rem;
		gap: clamp(0px, calc(8dvh - 40px), 32px);
	}

	/* Hide scrollbar on the navigation rail */
	:global(.app-shell > .m3-container .rail) {
		scrollbar-width: none;
	}

	:global(.app-shell > .m3-container .rail::-webkit-scrollbar) {
		display: none;
	}

	/* Tint the rail icons to match the org panel's buttons */
	:global(.app-shell .rail > .items .m3-container .icon > svg),
	:global(.app-shell .rail .toggle) {
		color: var(--m3c-primary);
	}

	/* Give the menu toggle the same 56px round hover layer as the nav items */
	:global(.app-shell .rail .toggle) {
		box-sizing: border-box;
		align-self: flex-start;
		width: 56px;
		height: 56px;
		margin: 0;
		padding: 16px;
		border-radius: var(--m3-shape-full);
		transition: background-color var(--m3-easing);
	}

	@media (hover: hover) {
		:global(.app-shell .rail .toggle:hover) {
			background-color: color-mix(in srgb, var(--m3c-on-surface-variant) 8%, transparent);
		}
	}

	:global(.app-shell .rail .toggle:focus-visible),
	:global(.app-shell .rail .toggle:active) {
		background-color: color-mix(in srgb, var(--m3c-on-surface-variant) 12%, transparent);
	}

	/* Pin the account item to the bottom of the rail */
	.rail-bottom {
		margin-top: auto;
	}

	/*
	 * Org panel. Like the nav items, the badge stays put in both rail states (centered on the
	 * same axis as the nav icons) and only the text fades. The fixed height keeps the items
	 * below from shifting.
	 */
	.org-panel {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		height: 5rem;
		overflow: hidden;
	}

	.org-badge {
		width: 2.25rem;
		height: 2.25rem;
		margin-block-start: 0.5rem;
		/* (56px collapsed slot - badge width) / 2 */
		margin-inline-start: calc((56px - 2.25rem) / 2);
		border-radius: 50%;
		background-color: var(--m3c-primary-container);
		color: var(--m3c-on-primary-container);
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 600;
		font-size: 0.8rem;
		flex-shrink: 0;
	}

	.org-info {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		/* Centers the name line (1.25rem) on the badge: 0.5rem + (2.25rem - 1.25rem) / 2 */
		margin-block-start: 1rem;
		/* Fixed width so the text doesn't reflow while the rail animates */
		width: 7.5rem;
		flex-shrink: 0;
		opacity: 0;
		transition: opacity var(--m3-easing-fast);
	}

	.org-panel.open .org-info {
		opacity: 1;
	}

	.org-name {
		@apply --m3-label-large;
		color: var(--m3c-on-surface);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.org-actions {
		display: flex;
		gap: 0.125rem;
		margin-inline-start: -0.5rem;
	}
</style>
