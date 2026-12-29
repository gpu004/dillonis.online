type Mode = 'NORMAL' | 'INSERT' | 'VISUAL';

/** The focused menu item or project, 'other' for any other element, or null. */
export type Focus = number | 'other' | null;

export type Input = {
	event: Pick<
		KeyboardEvent,
		| 'key'
		| 'repeat'
		| 'ctrlKey'
		| 'altKey'
		| 'metaKey'
		| 'isComposing'
		| 'defaultPrevented'
	>;
	editable: boolean;
	dialogOpen: boolean;
	focus: Focus;
	now: number;
};

export type Effect =
	| { type: 'focus' | 'blur' | 'open'; index: number }
	| { type: 'openKeybinds' | 'closeKeybinds' | 'goHome' | 'scrollToTop' };

export type Step<State> = {
	state: State;
	handled: boolean;
	effect: Effect | null;
};

export type LinksState = {
	mode: Mode;
	sequence: string;
	/** The item Escape focuses again after INSERT or VISUAL blurred it. */
	remembered: number | null;
	firstJ: number | null;
};

export type ProjectsState = { selected: number; firstG: number | null };

export const linksStart: LinksState = {
	mode: 'NORMAL',
	sequence: '',
	remembered: null,
	firstJ: null
};

export const projectsStart: ProjectsState = { selected: 0, firstG: null };

const pass = <State>(state: State): Step<State> => ({
	state,
	handled: false,
	effect: null
});

const handle = <State>(
	state: State,
	effect: Effect | null = null
): Step<State> => ({ state, handled: true, effect });

const isChord = (first: number | null, now: number, within: number) =>
	first !== null && now - first < within;

/** The keys both pages treat alike, or null when the page decides. */
function stepShared<State>(
	state: State,
	{ event, editable, dialogOpen }: Input
): Step<State> | null {
	const { key, repeat, ctrlKey } = event;
	if (
		event.altKey ||
		event.metaKey ||
		event.isComposing ||
		event.defaultPrevented ||
		editable
	) {
		return pass(state);
	}
	if (dialogOpen) {
		return !ctrlKey && !repeat && (key === 'q' || key === '?')
			? handle(state, { type: 'closeKeybinds' })
			: pass(state);
	}
	if (key === '?' && !ctrlKey) {
		return repeat ? pass(state) : handle(state, { type: 'openKeybinds' });
	}
	return null;
}

export function stepLinks(
	shortcuts: ReadonlyArray<string>,
	before: LinksState,
	input: Input
): Step<LinksState> {
	const { event, focus, now } = input;
	const { key, repeat, ctrlKey } = event;
	// Any new press ends a pending jj. A held key is still the same press.
	const state = repeat ? before : { ...before, firstJ: null };
	const shared = stepShared(state, input);
	if (shared) {
		return shared;
	}
	if (ctrlKey) {
		return pass(state);
	}

	const { mode } = state;
	const pressed = key.toLowerCase();
	const position = typeof focus === 'number' ? focus : null;

	if (mode === 'NORMAL') {
		const enter = (nextMode: Mode, sequence: string) =>
			handle(
				{ mode: nextMode, sequence, remembered: position, firstJ: null },
				position === null ? null : { type: 'blur', index: position }
			);
		if (key === 'j' || key === 'k') {
			const next = position === null ? 0 : position + (key === 'j' ? 1 : -1);
			// The Keybinds button follows the shortcut links.
			const index = Math.max(0, Math.min(shortcuts.length, next));
			return handle(state, { type: 'focus', index });
		}
		if (key === 'i') {
			return enter('INSERT', '');
		}
		if (pressed === 'v') {
			return enter('VISUAL', '');
		}
		if (shortcuts.some((keys) => keys.startsWith(pressed))) {
			return enter('INSERT', pressed);
		}
		return pass(state);
	}

	if (key === 'Escape' || (mode === 'INSERT' && pressed === 'n')) {
		const index = position ?? state.remembered;
		return handle(linksStart, index === null ? null : { type: 'focus', index });
	}
	if (key === 'j' && !repeat) {
		return handle(
			isChord(before.firstJ, now, 200) ? linksStart : { ...state, firstJ: now }
		);
	}
	if (
		mode === 'VISUAL' ||
		key === 'Tab' ||
		(key === 'Enter' && focus !== null)
	) {
		return pass(state);
	}
	if (key === 'Backspace') {
		return handle({ ...state, sequence: state.sequence.slice(0, -1) });
	}
	const sequence = state.sequence + pressed;
	const index = shortcuts.indexOf(sequence);
	if (index !== -1) {
		return handle(linksStart, { type: 'open', index });
	}
	return handle(
		shortcuts.some((keys) => keys.startsWith(sequence))
			? { ...state, sequence }
			: state
	);
}

export function stepProjects(
	count: number,
	before: ProjectsState,
	input: Input
): Step<ProjectsState> {
	const { event, focus, now } = input;
	const { key, repeat, ctrlKey } = event;
	const state = repeat ? before : { ...before, firstG: null };
	const shared = stepShared(state, input);
	if (shared) {
		return shared;
	}
	if (ctrlKey) {
		return key === 'o' && !repeat
			? handle(state, { type: 'goHome' })
			: pass(state);
	}

	const { selected } = state;
	if (key === 'j') {
		return handle({ ...state, selected: Math.min(selected + 1, count - 1) });
	}
	if (key === 'k') {
		const previous = Math.max(selected - 1, 0);
		// The heading and home link sit above the first project.
		return handle(
			{ ...state, selected: previous },
			previous === 0 ? { type: 'scrollToTop' } : null
		);
	}
	if (key === 'G') {
		return handle({ ...state, selected: count - 1 });
	}
	if (key === 'g' && !repeat) {
		return isChord(before.firstG, now, 500)
			? handle({ ...state, selected: 0 }, { type: 'scrollToTop' })
			: handle({ ...state, firstG: now });
	}
	if (key === 'o') {
		return handle(state, { type: 'open', index: selected });
	}
	if (key === 'Enter' && focus !== 'other') {
		return handle(state, { type: 'open', index: focus ?? selected });
	}
	return pass(state);
}
