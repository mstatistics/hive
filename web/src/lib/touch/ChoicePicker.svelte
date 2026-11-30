<script lang="ts" module>
	export interface Choice {
		value: string;
		label: string;
		detail?: string;
		disabled?: boolean;
	}
</script>

<script lang="ts">
	import FullScreen from './FullScreen.svelte';
	import PagedList from './PagedList.svelte';

	// Picks one of a set from large tiles, in place of a dropdown
	let {
		open = $bindable(false),
		title,
		options,
		value = $bindable('')
	}: { open?: boolean; title: string; options: Choice[]; value?: string } = $props();
</script>

<FullScreen bind:open {title}>
	<PagedList
		items={options}
		rows={4}
		columns={2}
		selected={(option) => option.value === value}
		disabled={(option) => option.disabled === true}
		onselect={(option) => {
			value = option.value;
			open = false;
		}}
	>
		{#snippet item(option)}
			<span class="lines">
				<span class="main">{option.label}</span>
				{#if option.detail}
					<span class="sub">{option.detail}</span>
				{/if}
			</span>
		{/snippet}
	</PagedList>
</FullScreen>
