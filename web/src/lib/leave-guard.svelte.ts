import { beforeNavigate, goto } from '$app/navigation';

// Holds navigation away from unsaved changes until the user says to discard them. Call it
// while a component is being set up.
export function guardUnsaved(unsaved: () => boolean) {
	let held = $state.raw<URL>();
	let allowed = false;

	beforeNavigate((navigation) => {
		const to = navigation.to?.url;
		// Links within the page keep the changes
		if (allowed || !unsaved() || to?.pathname === navigation.from?.url.pathname) return;
		// Closing or reloading the page gets the browser's own warning
		navigation.cancel();
		if (navigation.type !== 'leave') held = to;
	});

	return {
		get asking() {
			return held !== undefined;
		},
		stay() {
			held = undefined;
		},
		async discard() {
			const to = held;
			if (!to) return;
			held = undefined;
			allowed = true;
			// The URL comes from a link in the app, so it's already resolved
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(to);
			allowed = false;
		}
	};
}
