<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { Icon } from 'm3-svelte';
	import iconBackspace from '@ktibow/iconset-material-symbols/backspace-outline';
	import iconShift from '@ktibow/iconset-material-symbols/shift-outline';
	import iconShiftOnce from '@ktibow/iconset-material-symbols/shift';
	import iconShiftLock from '@ktibow/iconset-material-symbols/shift-lock';
	import iconSpace from '@ktibow/iconset-material-symbols/space-bar';
	import iconLeft from '@ktibow/iconset-material-symbols/chevron-left';
	import iconRight from '@ktibow/iconset-material-symbols/chevron-right';

	// The kiosk's keyboard. Tapping a text field opens it over the whole screen, with a copy
	// of the field's text on the top line. Done writes the copy back. It also stops the
	// device from showing its own keyboard.

	type Field = HTMLInputElement | HTMLTextAreaElement;
	type Action = 'shift' | 'backspace' | 'layer' | 'left' | 'right' | 'cancel' | 'done';
	// Width is relative to the other keys in the row. A key with neither is a gap.
	type Key = { char?: string; action?: Action; width: number };

	const TEXT_TYPES = ['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'time'];
	// Anything but printable ASCII
	const NOT_ASCII = /[^\x20-\x7e]/;

	// Where a field's own inputmode is kept while it's overridden
	const SAVED_MODE = 'data-kiosk-inputmode';

	let dialog = $state<HTMLDialogElement>();
	let box = $state<HTMLInputElement>();
	let target = $state<Field>();
	let label = $state('');
	let text = $state('');
	let pad = $state<'letters' | 'symbols' | 'numbers'>('letters');
	let shift = $state<'off' | 'once' | 'lock'>('off');

	const isTime = $derived(target?.type === 'time');
	// A time field silently empties itself if given anything but a time
	const canFinish = $derived(!isTime || text === '' || /^([01]?\d|2[0-3]):[0-5]\d$/.test(text));

	const chars = (row: string, width = 1): Key[] => [...row].map((char) => ({ char, width }));
	const key = (action: Action, width: number): Key => ({ action, width });

	const bottomRow = $derived<Key[]>([
		key('cancel', 1.5),
		key('layer', 1.25),
		{ char: ',', width: 0.9 },
		{ char: ' ', width: 3.25 },
		{ char: '.', width: 0.9 },
		key('left', 0.85),
		key('right', 0.85),
		key('done', 1.5)
	]);

	const rows = $derived.by((): Key[][] => {
		if (pad === 'numbers') {
			return [
				[...chars('789'), key('backspace', 1)],
				chars('456:'),
				chars('123.'),
				[...chars('-0'), key('left', 1), key('right', 1)],
				[key('cancel', 2), key('done', 2)]
			];
		}
		const digits = chars('1234567890');
		if (pad === 'symbols') {
			// With the digits, comma, period and space, this is all of printable ASCII
			return [
				digits,
				chars('!@#$%^&*()'),
				chars('-_=+[]{}\\|~'),
				[...chars('`;:\'"<>/?'), key('backspace', 1.5)],
				bottomRow
			];
		}
		const letters = (row: string) => chars(shift === 'off' ? row : row.toUpperCase());
		return [
			digits,
			letters('qwertyuiop'),
			[{ width: 0.5 }, ...letters('asdfghjkl'), { width: 0.5 }],
			[key('shift', 1.5), ...letters('zxcvbnm'), key('backspace', 1.5)],
			bottomRow
		];
	});

	const names: Record<Action, string> = {
		shift: 'Shift',
		backspace: 'Backspace',
		layer: 'Switch between letters and symbols',
		left: 'Move left',
		right: 'Move right',
		cancel: 'Cancel',
		done: 'Done'
	};

	function isTextField(element: unknown): element is Field {
		if (element instanceof HTMLTextAreaElement) return !element.disabled && !element.readOnly;
		return (
			element instanceof HTMLInputElement &&
			TEXT_TYPES.includes(element.type) &&
			!element.disabled &&
			!element.readOnly
		);
	}

	// Opens on a tap, not on focus: focus returns to the field when the keyboard closes
	async function open(event: MouseEvent) {
		const field = event.target;
		if (target || !isTextField(field)) return;
		target = field;
		label = field.labels?.[0]?.textContent?.trim() || field.getAttribute('aria-label') || '';
		const mode = field.getAttribute(SAVED_MODE);
		const numeric =
			field.type === 'number' || field.type === 'time' || mode === 'numeric' || mode === 'decimal';
		pad = numeric ? 'numbers' : 'letters';
		shift = 'off';
		text = oneLine(field.value);
		await tick();
		// A modal dialog opened last sits above any dialog the field is in
		dialog!.showModal();
		box!.value = text;
		reveal(text.length);
	}

	// The keyboard has a single line, so a multiline field's line breaks become spaces
	const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ');

	// Puts the caret at a position and scrolls to it, which only focusing does reliably
	function reveal(caret: number) {
		box!.blur();
		box!.setSelectionRange(caret, caret);
		box!.focus();
	}

	function replace(insert: string, start: number, end: number) {
		const limit = target!.maxLength;
		if (limit >= 0 && box!.value.length - (end - start) + insert.length > limit) return;
		box!.setRangeText(insert, start, end, 'end');
		text = box!.value;
		reveal(box!.selectionStart!);
	}

	function press(pressed: Key) {
		if (!box) return;
		const start = box.selectionStart ?? box.value.length;
		const end = box.selectionEnd ?? start;
		if (pressed.char !== undefined) {
			replace(pressed.char, start, end);
			if (shift === 'once') shift = 'off';
		} else if (pressed.action === 'backspace') {
			if (end > 0) replace('', start === end ? start - 1 : start, end);
		} else if (pressed.action === 'left') {
			reveal(Math.max(0, start === end ? start - 1 : start));
		} else if (pressed.action === 'right') {
			reveal(Math.min(box.value.length, start === end ? end + 1 : end));
		} else if (pressed.action === 'layer') {
			pad = pad === 'letters' ? 'symbols' : 'letters';
		} else if (pressed.action === 'shift') {
			tapShift();
		}
	}

	// One tap capitalizes the next letter. A quick second tap locks capitals.
	let shiftTapped = 0;
	function tapShift() {
		const now = performance.now();
		if (shift === 'off') shift = 'once';
		else if (shift === 'once' && now - shiftTapped < 400) shift = 'lock';
		else shift = 'off';
		shiftTapped = now;
	}

	// Holding backspace or an arrow repeats it
	let repeat: ReturnType<typeof setTimeout> | undefined;
	function stopRepeat() {
		clearTimeout(repeat);
		repeat = undefined;
	}

	// Keys act as soon as they're touched, so fast typing isn't dropped
	function pointerDown(event: PointerEvent, pressed: Key) {
		if (event.button !== 0 || pressed.action === 'cancel' || pressed.action === 'done') return;
		stopRepeat();
		press(pressed);
		if (!['backspace', 'left', 'right'].includes(pressed.action ?? '')) return;
		const again = (delay: number) => {
			repeat = setTimeout(() => {
				press(pressed);
				again(60);
			}, delay);
		};
		again(450);
	}

	// Cancel and Done wait for the click: closing on touch would let it land on the page
	// underneath. A click with no pointer comes from a keyboard or screen reader.
	function click(event: MouseEvent, pressed: Key) {
		if (pressed.action === 'cancel') dialog!.close();
		else if (pressed.action === 'done') finish();
		else if (event.detail === 0) press(pressed);
	}

	function finish() {
		if (!canFinish) return;
		const field = target!;
		// A time needs two digits for the hour
		const value = isTime && text !== '' ? text.padStart(5, '0') : text;
		dialog!.close();
		// An unedited field keeps its line breaks
		if (value === oneLine(field.value)) return;
		// Focus first, so a field that tidies up when it loses focus still does
		field.focus();
		field.value = value;
		field.dispatchEvent(new Event('input', { bubbles: true }));
		field.dispatchEvent(new Event('change', { bubbles: true }));
	}

	function closed() {
		stopRepeat();
		target = undefined;
	}

	// For typing and pasting into the top line without the on-screen keys
	function onlyAscii(event: InputEvent) {
		const added = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';
		if (NOT_ASCII.test(added)) event.preventDefault();
	}

	function boxKey(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		event.preventDefault();
		finish();
	}

	// inputmode="none" tells the browser not to show a keyboard. It's set on every field
	// ahead of time, since setting it once a field has focus is too late.
	function suppress(element: Element) {
		const mode = element.getAttribute('inputmode');
		if (mode === 'none') return;
		element.setAttribute(SAVED_MODE, mode ?? '');
		element.setAttribute('inputmode', 'none');
	}

	function suppressWithin(node: Node) {
		if (!(node instanceof Element)) return;
		if (node.matches('input, textarea')) suppress(node);
		node.querySelectorAll('input, textarea').forEach(suppress);
	}

	let observer: MutationObserver | undefined;
	onMount(() => {
		suppressWithin(document.body);
		observer = new MutationObserver((changes) => {
			for (const change of changes) {
				if (change.type === 'attributes') suppressWithin(change.target);
				else change.addedNodes.forEach(suppressWithin);
			}
		});
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			attributeFilter: ['inputmode']
		});
	});

	onDestroy(() => {
		stopRepeat();
		if (!observer) return;
		observer.disconnect();
		for (const field of document.querySelectorAll(`[${SAVED_MODE}]`)) {
			const mode = field.getAttribute(SAVED_MODE);
			if (mode) field.setAttribute('inputmode', mode);
			else field.removeAttribute('inputmode');
			field.removeAttribute(SAVED_MODE);
		}
	});
</script>

<svelte:document onclick={open} />
<svelte:window onpointerup={stopRepeat} onpointercancel={stopRepeat} />

{#if target}
	<dialog
		bind:this={dialog}
		class="keyboard"
		aria-label={label || 'Keyboard'}
		closedby="closerequest"
		onclose={closed}
	>
		<div class="line">
			{#if label}
				<span class="label" aria-hidden="true">{label}</span>
			{/if}
			<input
				bind:this={box}
				class="box"
				type={target.type === 'password' ? 'password' : 'text'}
				inputmode="none"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				aria-label={label || 'Text'}
				onbeforeinput={onlyAscii}
				oninput={() => (text = box!.value)}
				onkeydown={boxKey}
			/>
		</div>

		<div class="keys" class:numbers={pad === 'numbers'}>
			{#each rows as row, rowIndex (rowIndex)}
				<div class="row">
					{#each row as item, index (index)}
						{#if item.char === undefined && item.action === undefined}
							<span style:flex-grow={item.width}></span>
						{:else}
							<button
								type="button"
								class={['key', item.action]}
								class:on={item.action === 'shift' && shift !== 'off'}
								style:flex-grow={item.width}
								aria-label={item.action ? names[item.action] : item.char === ' ' ? 'Space' : undefined}
								aria-pressed={item.action === 'shift' ? shift !== 'off' : undefined}
								disabled={item.action === 'done' && !canFinish}
								onmousedown={(event) => event.preventDefault()}
								onpointerdown={(event) => pointerDown(event, item)}
								onclick={(event) => click(event, item)}
								oncontextmenu={(event) => event.preventDefault()}
							>
								<span class="cap">
									{#if item.action === 'shift'}
										<Icon
											icon={shift === 'lock' ? iconShiftLock : shift === 'once' ? iconShiftOnce : iconShift}
											size={28}
										/>
									{:else if item.action === 'backspace'}
										<Icon icon={iconBackspace} size={28} />
									{:else if item.action === 'left'}
										<Icon icon={iconLeft} size={28} />
									{:else if item.action === 'right'}
										<Icon icon={iconRight} size={28} />
									{:else if item.action === 'layer'}
										{pad === 'letters' ? '#+=' : 'ABC'}
									{:else if item.action}
										{names[item.action]}
									{:else if item.char === ' '}
										<Icon icon={iconSpace} size={28} />
									{:else}
										{item.char}
									{/if}
								</span>
							</button>
						{/if}
					{/each}
				</div>
			{/each}
		</div>
	</dialog>
{/if}

<style>
	.keyboard {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		max-width: 100%;
		max-height: 100%;
		margin: 0;
		padding: 0;
		border: none;
		background: var(--m3c-surface-container);
		color: var(--m3c-on-surface);
	}

	.keyboard[open] {
		display: flex;
		flex-direction: column;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-shrink: 0;
		height: 4rem;
		padding-inline: 1rem;
		background: var(--m3c-surface);
		border-bottom: 2px solid var(--m3c-primary);
	}

	.label {
		@apply --m3-label-large;
		max-width: 35%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--m3c-primary);
	}

	.box {
		flex: 1;
		min-width: 0;
		height: 2rem;
		margin: 0;
		padding: 0;
		border: none;
		outline: none;
		background: transparent;
		color: var(--m3c-on-surface);
		caret-color: var(--m3c-primary);
		font-family: var(--m3-font);
		font-size: 1.5rem;
		line-height: 2rem;
	}

	/* It's the only text on screen and always has the caret, so a focus ring adds nothing */
	.box:focus,
	.box:focus-visible {
		outline: none;
		animation: none;
	}

	.keys {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
		padding: 0.25rem;
		/* Touches type, and never scroll or zoom */
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}

	.row {
		display: flex;
		flex: 1;
		min-height: 0;
	}

	.row > * {
		flex-basis: 0;
		min-width: 0;
	}

	/* The padding spaces the keys apart while leaving no dead spots between them */
	.key {
		display: flex;
		padding: 0.1875rem;
		border: none;
		background: transparent;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.cap {
		--key-color: var(--m3c-surface-container-lowest);
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		border-radius: var(--m3-shape-medium);
		background: var(--key-color);
		color: var(--m3c-on-surface);
		font-family: var(--m3-font);
		font-size: 1.625rem;
		transition: border-radius var(--m3-easing-fast);
	}

	/* The lowest container is black in dark mode, where keys need to be lighter */
	@media (prefers-color-scheme: dark) {
		.cap {
			--key-color: var(--m3c-surface-container-highest);
		}
	}

	.shift .cap,
	.backspace .cap,
	.layer .cap,
	.left .cap,
	.right .cap,
	.cancel .cap {
		--key-color: var(--m3c-secondary-container);
		color: var(--m3c-on-secondary-container);
	}

	.layer .cap,
	.cancel .cap,
	.done .cap {
		@apply --m3-title-medium;
	}

	.done .cap,
	.shift.on .cap {
		--key-color: var(--m3c-primary);
		color: var(--m3c-on-primary);
	}

	.numbers .cap {
		font-size: 2rem;
	}

	.numbers :is(.cancel, .done) .cap {
		@apply --m3-title-large;
	}

	.key:active:not(:disabled) .cap {
		border-radius: var(--m3-shape-small);
		background: color-mix(in srgb, currentColor 12%, var(--key-color));
	}

	.key:focus-visible {
		outline: none;
	}

	.key:focus-visible .cap {
		outline: 3px solid var(--m3c-secondary);
		outline-offset: -3px;
	}

	.key:disabled {
		cursor: default;
	}

	.key:disabled .cap {
		background: color-mix(in srgb, var(--m3c-on-surface) 10%, transparent);
		color: color-mix(in srgb, var(--m3c-on-surface) 38%, transparent);
	}
</style>
