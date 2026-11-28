<script lang="ts">
	import { Button, FAB, Icon } from 'm3-svelte';
	import iconAdd from '@ktibow/iconset-material-symbols/add';

	// A page's main add action: a header button, or an FAB on small screens. Pages should
	// leave room below their content for the FAB.
	let { label, onclick }: { label: string; onclick: () => void } = $props();
</script>

<div class="header-action">
	<Button iconType="left" {onclick}>
		<Icon icon={iconAdd} />
		{label}
	</Button>
</div>

<div class="fab">
	<FAB icon={iconAdd} aria-label={label} title={label} {onclick} />
</div>

<style>
	.fab {
		display: none;
	}

	@media (width < 600px) {
		.header-action {
			display: none;
		}

		.fab {
			display: block;
			position: fixed;
			/* Above rows and cards, which come later on the page and are positioned too */
			z-index: 2;
			inset-block-end: 1rem;
			inset-inline-end: 1rem;
		}
	}
</style>
