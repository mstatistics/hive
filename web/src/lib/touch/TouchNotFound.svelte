<script lang="ts">
	import iconHome from '@ktibow/iconset-material-symbols/home';
	import Screen from './Screen.svelte';
	import TouchButton from './TouchButton.svelte';

	let { message = 'Page not found' }: { message?: string } = $props();
</script>

<Screen title={message}>
	<div>
		<TouchButton variant="filled" icon={iconHome} href="/">Home</TouchButton>
	</div>
</Screen>
