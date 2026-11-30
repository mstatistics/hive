<script lang="ts">
	import { endTrial, trialDay, type AfterEnd } from '#lib/lifecycle.svelte.ts';
	import type { Trial } from '#lib/mock.ts';
	import FullScreen from './FullScreen.svelte';
	import TouchButton from './TouchButton.svelte';

	// Ends the running trial with nothing following it, saying what the device does then
	let { open = $bindable(false), trial }: { open?: boolean; trial: Trial } = $props();

	let after = $state<AfterEnd>('keep');
	$effect.pre(() => {
		if (open) after = 'keep';
	});

	const choices: { value: AfterEnd; label: string }[] = [
		{ value: 'keep', label: 'Keep conditions' },
		{ value: 'off', label: 'Turn everything off' }
	];
</script>

<FullScreen
	bind:open
	title="End trial"
	confirmLabel="End trial"
	onconfirm={() => endTrial(trial, after)}
>
	<p class="what">{trial.name}, day {Math.max(0, trialDay(trial))}</p>
	<p class="label" id="after-end">After it ends</p>
	<div class="choices" role="group" aria-labelledby="after-end">
		{#each choices as choice (choice.value)}
			<TouchButton
				variant="outlined"
				selected={after === choice.value}
				onclick={() => (after = choice.value)}
			>
				{choice.label}
			</TouchButton>
		{/each}
	</div>
</FullScreen>

<style>
	p {
		margin: 0;
	}

	.what {
		@apply --m3-headline-medium;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.label {
		@apply --m3-title-medium;
		margin-top: auto;
		color: var(--m3c-on-surface-variant);
	}

	.choices {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-auto-rows: 7rem;
		gap: 0.75rem;
		margin-bottom: auto;
	}
</style>
