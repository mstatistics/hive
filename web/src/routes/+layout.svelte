<script lang="ts">
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { NavigationRail, NavigationRailItem, Button, Icon } from 'm3-svelte';
	import { dev } from '$app/env';
	import { afterNavigate } from '$app/navigation';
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
	import OnscreenKeyboard from '#lib/components/OnscreenKeyboard.svelte';
	import TouchNav from '#lib/touch/TouchNav.svelte';
	import ScreenFrame from '#lib/components/ScreenFrame.svelte';
	import { setKiosk } from '#lib/kiosk.ts';
	import { localeHour12, setClock } from '#lib/time-format.ts';
	import { currentOrg } from '#lib/mock.ts';

	let { data, children }: LayoutProps = $props();

	let railOpen = $state(false);
	// Below Material 3's expanded width, the website's open rail covers the page instead of
	// squeezing it
	const smallScreen = new MediaQuery('width < 840px', false);
	const covering = $derived(smallScreen.current && railOpen);
	afterNavigate(() => {
		if (smallScreen.current) railOpen = false;
	});
	const path = $derived(page.url.pathname);

	// Dev builds only: `?frame` previews the app at the touchscreen's size. Read once, so the
	// frame stays for as long as this page is open.
	const framed = dev && page.url.searchParams.has('frame');

	// The page inside that frame is always in kiosk mode. It can tell from the iframe it's in,
	// which lasts through navigation and reloads, so nothing is saved. Only the browser knows
	// this, so the normal sidebar shows briefly while the page loads.
	let insideFrame = $state(false);
	onMount(() => {
		insideFrame = dev && window.frameElement?.hasAttribute('data-screen-frame') === true;
	});
	const kiosk = $derived(insideFrame || data.kiosk);
	// Kept here once chosen, as changing the cookie doesn't reload the layout's data
	let chosenClock = $state<string>();
	const clock = $derived(chosenClock ?? data.clock);
	setClock({
		get hour12() {
			return clock ? clock === '12' : localeHour12();
		},
		choose(hour12) {
			chosenClock = hour12 ? '12' : '24';
			document.cookie = `clock=${chosenClock}; path=/; max-age=31536000; samesite=lax`;
		}
	});

	// Lets the global rules below reach every part of the page, including the on-screen keyboard
	$effect(() => {
		document.body.classList.toggle('kiosk', kiosk);
		return () => document.body.classList.remove('kiosk');
	});

	setKiosk({
		get current() {
			return kiosk;
		}
	});
</script>

<svelte:head>
	<title>Hive Greenhouse</title>
	<!-- <link rel="icon" href={favicon} /> -->
</svelte:head>

{#snippet orgPanel(isOpen: boolean)}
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

{#if framed}
	<ScreenFrame url={page.url} />
{:else}
	<div class="app-shell">
		{#if kiosk}
			<TouchNav {path} />
		{:else}
			<NavigationRail
				collapse
				bind:open={railOpen}
				modal={smallScreen.current}
				iconType="full"
				fab={orgPanel}
			>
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
		{/if}

		<!-- Touch screens fit the display, so nothing scrolls -->
		<main class="main-content" class:kiosk inert={covering && !kiosk}>
			{@render children()}
		</main>
	</div>

	{#if kiosk}
		<OnscreenKeyboard />
	{/if}
{/if}

<style>
	/* A touchscreen has no use for selecting text, and a long press would start it */
	:global(body.kiosk) {
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}

	:global(body.kiosk input),
	:global(body.kiosk textarea) {
		user-select: text;
		-webkit-user-select: text;
	}

	.app-shell {
		display: flex;
		height: 100dvh;
		overflow: hidden;
		background: var(--m3c-surface-container);
	}

	/* Keeps the modal rail and its scrim above the page */
	.app-shell > :global(.m3-container) {
		position: relative;
		z-index: 10;
		flex-shrink: 0;
	}

	.main-content {
		flex: 1;
		overflow-y: auto;
		padding: 2rem 2.5rem;
		background: var(--m3c-surface);
	}

	.main-content.kiosk {
		min-width: 0;
		padding: 0;
		overflow: hidden;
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
