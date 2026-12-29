import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	array,
	assert as assertProperty,
	constant,
	constantFrom,
	integer,
	nat,
	oneof,
	property,
	record
} from 'fast-check';
import type { Focus, Input, Step } from '../src/keys.ts';
import {
	linksStart,
	projectsStart,
	stepLinks,
	stepProjects
} from '../src/keys.ts';
import { menu } from '../src/menu-data.ts';

type Press = { key: string; gap: number } & Partial<
	Omit<Input['event'], 'key' | 'repeat'> & { editable: boolean }
>;
/** Besides a press: a held key repeats, focus moves, or Keybinds is clicked. */
type Action = Press | { hold: number } | { focus: Focus } | 'clickKeybinds';

type World<State> = {
	state: State;
	focus: Focus;
	/** Where focus returns when the open dialog closes. */
	dialog: { returnTo: Focus } | null;
	now: number;
};
type Frame<State> = {
	press: Required<Press>;
	input: Input;
	/** The press before this one. A repeat belongs to the press it follows. */
	previous: Frame<State> | null;
	before: World<State>;
	step: Step<State>;
	after: World<State>;
};
type Page<State> = {
	start: State;
	step: (state: State, input: Input) => Step<State>;
	keybindsButton: Focus;
};

const shortcuts = menu.map(({ keys }) => keys);
const projectCount = 4;
const links: Page<typeof linksStart> = {
	start: linksStart,
	step: (state, input) => stepLinks(shortcuts, state, input),
	keybindsButton: shortcuts.length
};
const projects: Page<typeof projectsStart> = {
	start: projectsStart,
	step: (state, input) => stepProjects(projectCount, state, input),
	keybindsButton: 'other'
};

/** Plays actions against a page, standing in for the browser's own behaviour. */
function play<State>(
	{ start, step, keybindsButton }: Page<State>,
	actions: ReadonlyArray<Action>
) {
	let world: World<State> = { state: start, focus: null, dialog: null, now: 0 };
	const frames: Array<Frame<State>> = [];
	let previous: Frame<State> | null = null;
	const openDialog = (returnTo: Focus) => {
		world = { ...world, focus: 'other', dialog: { returnTo } };
	};
	for (const action of actions) {
		if (action === 'clickKeybinds') {
			if (!world.dialog) {
				openDialog(keybindsButton);
			}
			continue;
		}
		if ('focus' in action) {
			if (!world.dialog) {
				world = { ...world, focus: action.focus };
			}
			continue;
		}
		const repeat = 'hold' in action;
		if (repeat && !previous) {
			continue;
		}
		const press = {
			key: '',
			ctrlKey: false,
			altKey: false,
			metaKey: false,
			isComposing: false,
			defaultPrevented: false,
			editable: false,
			...(repeat ? { ...previous?.press, gap: action.hold } : action)
		};
		const before = { ...world, now: world.now + press.gap };
		const input = {
			event: { ...press, repeat },
			editable: press.editable,
			dialogOpen: before.dialog !== null,
			focus: before.focus,
			now: before.now
		};
		const result = step(before.state, input);
		world = { ...before, state: result.state };
		const closes =
			result.effect?.type === 'closeKeybinds' ||
			(press.key === 'Escape' && !result.handled);
		if (world.dialog && closes) {
			world = { ...world, focus: world.dialog.returnTo, dialog: null };
		} else if (result.effect?.type === 'openKeybinds') {
			openDialog(world.focus);
		} else if (result.effect?.type === 'focus') {
			world = { ...world, focus: result.effect.index };
		} else if (result.effect?.type === 'blur') {
			world = { ...world, focus: null };
		} else if (
			press.key === 'Enter' &&
			!result.handled &&
			!world.dialog &&
			world.focus === keybindsButton
		) {
			openDialog(keybindsButton);
		}
		const frame: Frame<State> = {
			press,
			input,
			previous,
			before,
			step: result,
			after: world
		};
		frames.push(frame);
		previous = repeat ? previous : frame;
	}
	return { frames, world };
}

const type = (keys: ReadonlyArray<string>, gap = 50): Array<Press> =>
	keys.map((key) => ({ key, gap }));

const rarely = integer({ min: 0, max: 19 }).map((roll) => roll === 0);
const actions = (itemCount: number) =>
	array(
		oneof(
			{
				weight: 12,
				arbitrary: record({
					key: oneof(
						{ weight: 2, arbitrary: constantFrom('j', 'g') },
						{
							weight: 3,
							arbitrary: constantFrom(
								...Array.from(`${shortcuts.join('')}jkivnq?JGNV `),
								'Escape',
								'Enter',
								'Tab',
								'Backspace',
								'Shift'
							)
						}
					),
					gap: oneof(
						integer({ min: 0, max: 120 }),
						constantFrom(199, 200, 499, 500),
						integer({ min: 0, max: 1000 })
					),
					ctrlKey: rarely,
					altKey: rarely,
					metaKey: rarely,
					isComposing: rarely,
					defaultPrevented: rarely,
					editable: rarely
				})
			},
			{
				weight: 2,
				arbitrary: record({
					focus: oneof(
						nat({ max: itemCount - 1 }),
						constantFrom('other' as const, null)
					)
				})
			},
			{ weight: 2, arbitrary: record({ hold: nat({ max: 300 }) }) },
			{ weight: 1, arbitrary: constant('clickKeybinds' as const) }
		),
		{ maxLength: 60, size: 'max' }
	);
const linksActions = actions(shortcuts.length + 1);
const projectActions = actions(projectCount);

/** Checks every key press of random sessions on a page. */
function always<State>(
	page: Page<State>,
	arbitrary: typeof linksActions,
	check: (frame: Frame<State>) => void
) {
	return assertProperty(
		property(arbitrary, (session) => {
			play(page, session).frames.forEach(check);
		}),
		{ numRuns: 1000 }
	);
}

const reachesPage = ({ press, before }: Frame<unknown>) =>
	!before.dialog &&
	!press.ctrlKey &&
	!press.altKey &&
	!press.metaKey &&
	!press.isComposing &&
	!press.defaultPrevented &&
	!press.editable;

/** Whether this is the second of two consecutive presses of a key in time. */
const isSecondPress = (
	{ press, input, previous, before }: Frame<unknown>,
	key: string,
	within: number
) =>
	previous !== null &&
	!input.event.repeat &&
	press.key === key &&
	previous.press.key === key &&
	reachesPage(previous) &&
	before.now - previous.before.now < within;

void describe('Links', () => {
	void it('keeps j g j in INSERT and VISUAL', () => {
		for (const [entry, mode] of [
			['i', 'INSERT'],
			['v', 'VISUAL']
		]) {
			const { world } = play(links, type([entry, 'j', 'g', 'j']));
			assert.equal(world.state.mode, mode);
		}
	});

	void it('leaves Enter on a focused item in INSERT to the browser', () => {
		const { frames } = play(links, [
			...type(['i']),
			{ focus: 3 },
			...type(['Enter'])
		]);
		assert.equal(frames.at(-1)?.step.handled, false);
	});

	void it('moves on from the item that browser Back focused', () => {
		const { world } = play(links, [{ focus: 5 }, ...type(['j'])]);
		assert.equal(world.focus, 6);
	});

	void it('moves on from the Keybinds button after closing it and typing jj', () => {
		const { world } = play(links, [
			...type(['i']),
			'clickKeybinds',
			...type(['q', 'j', 'j', 'k'])
		]);
		assert.equal(world.state.mode, 'NORMAL');
		assert.equal(world.focus, shortcuts.length - 1);
	});

	void it('focuses the same item again when Escape leaves a mode', () => {
		for (const entry of ['i', 'v', 'g']) {
			const { world } = play(links, [{ focus: 2 }, ...type([entry, 'Escape'])]);
			assert.equal(world.focus, 2);
		}
	});

	void it('keeps the item focused in a mode when Escape or n leaves it', () => {
		for (const exit of ['Escape', 'n']) {
			const { world } = play(links, [
				{ focus: 2 },
				...type(['i']),
				{ focus: 5 },
				...type([exit])
			]);
			assert.equal(world.state.mode, 'NORMAL');
			assert.equal(world.focus, 5);
		}
	});

	void it('leaves focus where it is when jj leaves a mode', () => {
		for (const focus of [null, 5]) {
			const { world } = play(links, [
				{ focus: 2 },
				...type(['i']),
				{ focus },
				...type(['j', 'j'])
			]);
			assert.equal(world.state.mode, 'NORMAL');
			assert.equal(world.focus, focus);
		}
	});

	void it('blurs the focused item on entering INSERT or VISUAL', () => {
		for (const entry of ['i', 'v', 'g']) {
			const { world } = play(links, [{ focus: 2 }, ...type([entry])]);
			assert.equal(world.focus, null);
		}
	});

	void it('leaves a mode by jj only on two consecutive presses in time', async () => {
		await always(links, linksActions, (frame) => {
			const { before, after, press } = frame;
			if (press.key !== 'j' || before.state.mode === 'NORMAL') {
				return;
			}
			assert.equal(
				after.state.mode === 'NORMAL',
				reachesPage(frame) && isSecondPress(frame, 'j', 200)
			);
		});
	});

	void it('moves j and k from the focused item', async () => {
		await always(links, linksActions, (frame) => {
			const { press, before, after } = frame;
			if (
				!reachesPage(frame) ||
				before.state.mode !== 'NORMAL' ||
				(press.key !== 'j' && press.key !== 'k')
			) {
				return;
			}
			const moved =
				typeof before.focus === 'number'
					? before.focus + (press.key === 'j' ? 1 : -1)
					: 0;
			assert.equal(after.focus, Math.min(Math.max(moved, 0), shortcuts.length));
		});
	});

	void it('only focuses items and opens links that exist', async () => {
		await always(links, linksActions, ({ step: { effect } }) => {
			if (effect && 'index' in effect) {
				const last = shortcuts.length - (effect.type === 'open' ? 1 : 0);
				assert.ok(effect.index >= 0 && effect.index <= last);
			}
		});
	});

	void it('keeps the typed sequence an unfinished shortcut', async () => {
		await always(links, linksActions, ({ after: { state } }) => {
			assert.ok(
				state.sequence === '' ||
					(state.mode === 'INSERT' &&
						shortcuts.some(
							(keys) =>
								keys !== state.sequence && keys.startsWith(state.sequence)
						))
			);
		});
	});

	void it('reaches NORMAL with Escape from anywhere', async () => {
		await assertProperty(
			property(linksActions, (session) => {
				const { state } = play(links, [
					...session,
					...type(['Escape', 'Escape'])
				]).world;
				assert.equal(state.mode, 'NORMAL');
				assert.equal(state.sequence, '');
			}),
			{ numRuns: 1000 }
		);
	});

	void it('swallows Enter in INSERT only when nothing is focused', async () => {
		await always(links, linksActions, (frame) => {
			const { press, before, step } = frame;
			if (
				reachesPage(frame) &&
				press.key === 'Enter' &&
				before.state.mode === 'INSERT'
			) {
				assert.equal(step.handled, before.focus === null);
			}
		});
	});
});

void describe('Projects', () => {
	void it('keeps the selection after g x g', () => {
		const { world } = play(projects, type(['G', 'g', 'x', 'g']));
		assert.equal(world.state.selected, projectCount - 1);
	});

	void it('scrolls to the top whenever k or gg lands on the first project', async () => {
		await always(projects, projectActions, (frame) => {
			const { press, before, after, step } = frame;
			const scrolls = step.effect?.type === 'scrollToTop';
			if (scrolls) {
				assert.equal(after.state.selected, 0);
			}
			if (reachesPage(frame) && press.key === 'k') {
				assert.equal(scrolls, after.state.selected === 0);
			}
			// A third g starts a new pair, so check gg only where it moves.
			if (press.key === 'g' && before.state.selected !== 0) {
				assert.equal(scrolls, after.state.selected === 0);
			}
		});
	});

	void it('jumps to the top only on two consecutive presses of g in time', async () => {
		await always(projects, projectActions, (frame) => {
			const { press, before, after } = frame;
			if (press.key !== 'g' || before.state.selected === 0) {
				return;
			}
			assert.equal(
				after.state.selected,
				reachesPage(frame) && isSecondPress(frame, 'g', 500)
					? 0
					: before.state.selected
			);
		});
	});

	void it('keeps the selection and every opened project in range', async () => {
		await always(projects, projectActions, ({ after, step: { effect } }) => {
			for (const index of [
				after.state.selected,
				effect && 'index' in effect ? effect.index : 0
			]) {
				assert.ok(index >= 0 && index < projectCount);
			}
		});
	});

	void it('opens the focused project with Enter, or else the selected one', async () => {
		await always(projects, projectActions, (frame) => {
			const { press, before, step } = frame;
			if (reachesPage(frame) && press.key === 'Enter') {
				assert.deepEqual(
					step.effect,
					before.focus === 'other'
						? null
						: { type: 'open', index: before.focus ?? before.state.selected }
				);
			}
		});
	});
});

function describeSharedKeys<State extends object>(
	name: string,
	page: Page<State>,
	arbitrary: typeof linksActions,
	pending: { [Key in keyof State]?: null }
) {
	void describe(name, () => {
		void it('does nothing on the page while the dialog is open', async () => {
			await always(page, arbitrary, ({ press, before, step }) => {
				if (!before.dialog) {
					return;
				}
				assert.deepEqual(
					{ ...step.state, ...pending },
					{ ...before.state, ...pending }
				);
				assert.ok(
					step.effect === null ||
						(step.effect.type === 'closeKeybinds' &&
							(press.key === 'q' || press.key === '?'))
				);
			});
		});

		void it('leaves modified, composing and editable input alone', async () => {
			await always(page, arbitrary, (frame) => {
				const { press, input, before, step } = frame;
				if (reachesPage(frame) || before.dialog) {
					return;
				}
				assert.deepEqual(
					{ ...step.state, ...pending },
					{ ...before.state, ...pending }
				);
				const goesHome =
					page.keybindsButton === 'other' &&
					press.key === 'o' &&
					!input.event.repeat;
				assert.ok(
					!step.handled || (goesHome && step.effect?.type === 'goHome')
				);
			});
		});

		void it('treats a held key as one press and otherwise repeats its action', async () => {
			await always(page, arbitrary, ({ input, before, step }) => {
				if (!input.event.repeat) {
					return;
				}
				const fresh = page.step(
					{ ...before.state, ...pending },
					{ ...input, event: { ...input.event, repeat: false } }
				);
				const once =
					fresh.effect?.type === 'openKeybinds' ||
					fresh.effect?.type === 'closeKeybinds' ||
					fresh.effect?.type === 'goHome';
				assert.deepEqual(step.effect, once ? null : fresh.effect);
				assert.deepEqual(
					{ ...step.state, ...pending },
					{ ...fresh.state, ...pending }
				);
			});
		});
	});
}
describeSharedKeys('Shared keys on Links', links, linksActions, {
	firstJ: null
});
describeSharedKeys('Shared keys on Projects', projects, projectActions, {
	firstG: null
});

const completes = (table: ReadonlyArray<string>, index: number) =>
	[10, 1000].every((gap) => {
		const { frames } = play(
			{ ...links, step: (state, input) => stepLinks(table, state, input) },
			type(Array.from(table[index]), gap)
		);
		const effect = frames.at(-1)?.step.effect;
		return effect?.type === 'open' && effect.index === index;
	});

void describe('Shortcuts', () => {
	void it('are never the start of another shortcut', () => {
		for (const [index, keys] of shortcuts.entries()) {
			assert.ok(
				!shortcuts.some(
					(other, position) => position !== index && other.startsWith(keys)
				),
				keys
			);
		}
	});

	void it('all open by typing them in NORMAL', () => {
		for (const [index, keys] of shortcuts.entries()) {
			assert.ok(completes(shortcuts, index), keys);
		}
	});

	void it('cannot use keys that modes already use', () => {
		for (const keys of ['gnh', 'gjj', 'gj', 'ih', 'vh', 'kh', 'gH', 'g']) {
			assert.equal(completes([keys], 0), false, keys);
		}
	});
});
