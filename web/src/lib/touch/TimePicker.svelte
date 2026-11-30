<script lang="ts">
	import iconBackspace from '@ktibow/iconset-material-symbols/backspace-outline';
	import { parseTime, formatTime } from '#lib/recipe.ts';
	import { getClock } from '#lib/time-format.ts';
	import FullScreen from './FullScreen.svelte';
	import TouchButton from './TouchButton.svelte';

	// Types an exact time, with AM and PM if the user prefers 12-hour times. The value is
	// always 24-hour "HH:MM".
	let {
		open = $bindable(false),
		title,
		value,
		onchange
	}: { open?: boolean; title: string; value: string; onchange: (value: string) => void } =
		$props();

	const clock = getClock();
	let hour12 = $state(false);
	// The digits typed, such as "930" for 9:30
	let digits = $state('');
	let pm = $state(false);
	// The first key replaces the time that was there
	let fresh = true;

	$effect.pre(() => {
		if (!open) return;
		hour12 = clock.hour12;
		const minute = parseTime(value) ?? 0;
		const hour = Math.floor(minute / 60);
		pm = hour >= 12;
		const shown = hour12 ? hour % 12 || 12 : hour;
		digits = `${shown}${String(minute % 60).padStart(2, '0')}`;
		fresh = true;
	});

	function press(digit: string) {
		if (fresh) digits = '';
		fresh = false;
		if (digits.length < 4) digits += digit;
	}

	function erase() {
		fresh = false;
		digits = digits.slice(0, -1);
	}

	// One or two digits are an hour. With more, the last two are the minutes.
	const parts = $derived(
		digits.length > 2
			? { hour: digits.slice(0, -2), minute: digits.slice(-2) }
			: { hour: digits, minute: '00' }
	);
	const result = $derived.by(() => {
		if (digits === '') return undefined;
		const hour = Number(parts.hour);
		const minute = Number(parts.minute);
		if (minute > 59 || (hour12 ? hour < 1 || hour > 12 : hour > 23)) return undefined;
		const hour24 = hour12 ? (hour % 12) + (pm ? 12 : 0) : hour;
		return formatTime(hour24 * 60 + minute);
	});
</script>

<FullScreen
	bind:open
	{title}
	confirmLabel="Set"
	canConfirm={result !== undefined}
	onconfirm={() => onchange(result!)}
>
	<div class="picker">
		<div class="side">
			<output class={{ wrong: result === undefined }} aria-live="polite">
				{digits === '' ? '–:–' : `${parts.hour}:${parts.minute}`}
			</output>
			{#if hour12}
				<div class="period" role="group" aria-label="AM or PM">
					<TouchButton variant="outlined" selected={!pm} onclick={() => (pm = false)}>
						AM
					</TouchButton>
					<TouchButton variant="outlined" selected={pm} onclick={() => (pm = true)}>
						PM
					</TouchButton>
				</div>
			{/if}
		</div>
		<div class="pad">
			{#each ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as digit (digit)}
				<TouchButton onclick={() => press(digit)}>{digit}</TouchButton>
			{/each}
			<span></span>
			<TouchButton onclick={() => press('0')}>0</TouchButton>
			<TouchButton icon={iconBackspace} label="Backspace" onclick={erase} />
		</div>
	</div>
</FullScreen>

<style>
	.picker {
		display: grid;
		flex: 1;
		grid-template-columns: 1fr 1fr;
		gap: 1.5rem;
		min-height: 0;
	}

	.side {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 1.5rem;
	}

	output {
		@apply --m3-display-large;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	.wrong {
		color: var(--m3c-error);
	}

	.period {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-auto-rows: 5rem;
		gap: 0.75rem;
	}

	.pad {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		grid-template-rows: repeat(4, minmax(0, 1fr));
		gap: 0.5rem;
		min-height: 0;
	}

	.pad :global(button) {
		font-size: 1.75rem;
	}
</style>
