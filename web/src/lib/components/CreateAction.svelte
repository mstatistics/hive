<script lang="ts">
	import type { Snippet } from 'svelte';
	import CreateButton from '#lib/components/CreateButton.svelte';
	import FormDialog from '#lib/components/FormDialog.svelte';

	// A CreateButton that opens a form dialog
	let {
		label,
		canCreate,
		onopen,
		oncreate,
		children
	}: {
		label: string;
		canCreate: boolean;
		onopen: () => void;
		oncreate: () => void;
		// The form fields. Call the argument to submit, e.g. on Enter.
		children: Snippet<[() => void]>;
	} = $props();

	let open = $state(false);

	// Also callable by the page, for other ways into the same dialog
	export function show() {
		onopen();
		open = true;
	}
</script>

<CreateButton {label} onclick={show} />

<FormDialog
	bind:open
	headline={label}
	confirmLabel="Create"
	canSubmit={canCreate}
	onsubmit={oncreate}
	{children}
/>
