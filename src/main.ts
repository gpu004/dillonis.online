import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import type { Effect, Focus, Input, Step } from './keys';
import { linksStart, projectsStart, stepLinks, stepProjects } from './keys';
import { homePath, isInternal, menu } from './menu-data';
import { startButterfly } from './butterfly';
import { startPool } from './pool';
import { startStoryMap } from './story-map';
import { startPostHog, trackLink } from './posthog';
import { projects } from './project-data';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './app.css';

function isEditable(target: EventTarget | null): boolean {
	if (!target || typeof target !== 'object') {
		return false;
	}
	if ('isContentEditable' in target && target.isContentEditable === true) {
		return true;
	}
	if ('tagName' in target && typeof target.tagName === 'string') {
		return (
			target.tagName === 'INPUT' ||
			target.tagName === 'TEXTAREA' ||
			target.tagName === 'SELECT'
		);
	}
	return false;
}

function openExternal(href: string) {
	trackLink(href);
	window.open(href, '_blank', 'noopener,noreferrer');
}

/** Rewriting unchanged text would clear a visitor's selection of it. */
function setText(element: Element | null, text: string) {
	if (element && element.textContent !== text) {
		element.textContent = text;
	}
}

function initKeybinds() {
	const dialog = document.querySelector<HTMLDialogElement>('dialog.keybinds');
	if (!dialog) {
		return null;
	}

	const open = () => {
		dialog.showModal();
	};

	// The browser focuses the previously focused element again.
	const close = () => {
		dialog.close();
	};

	dialog.querySelector('button')?.addEventListener('click', close);

	for (const trigger of document.querySelectorAll<HTMLButtonElement>(
		'button[aria-haspopup="dialog"]'
	)) {
		trigger.addEventListener('click', () => {
			// Safari does not focus a clicked button.
			trigger.focus();
			open();
		});
	}

	return {
		isOpen: () => dialog.open,
		open,
		close
	};
}

/** Feeds key presses to a page's step function and renders each new state. */
function runKeys<State>(
	keybinds: ReturnType<typeof initKeybinds>,
	page: {
		items: Array<HTMLElement>;
		start: State;
		step: (state: State, input: Input) => Step<State>;
		open: (index: number) => void;
		render: (state: State, focus: Focus) => void;
	}
) {
	const positions = new Map<Element, number>(
		page.items.map((item, index) => [item, index])
	);
	let state = page.start;

	const readFocus = (): Focus => {
		const active = document.activeElement;
		if (!active || active === document.body) {
			return null;
		}
		return positions.get(active) ?? 'other';
	};

	const update = (next: State) => {
		state = next;
		// The dialog holds focus while it is open, so the page keeps its position.
		if (!keybinds?.isOpen()) {
			page.render(state, readFocus());
		}
	};

	const perform = (effect: Effect) => {
		switch (effect.type) {
			case 'focus':
				page.items[effect.index]?.focus();
				break;
			case 'blur':
				page.items[effect.index]?.blur();
				break;
			case 'open':
				page.open(effect.index);
				break;
			case 'openKeybinds':
				keybinds?.open();
				break;
			case 'closeKeybinds':
				keybinds?.close();
				break;
			case 'scrollToTop':
				document.querySelector('[data-mode]')?.scrollTo({ top: 0 });
				break;
			case 'goHome':
				window.location.assign(homePath);
				break;
		}
	};

	document.addEventListener('keydown', (event) => {
		const next = page.step(state, {
			event,
			editable: isEditable(event.target),
			dialogOpen: keybinds?.isOpen() ?? false,
			focus: readFocus(),
			now: Date.now()
		});
		if (next.handled) {
			event.preventDefault();
		}
		update(next.state);
		if (next.effect) {
			perform(next.effect);
		}
	});

	for (const type of ['focusin', 'focusout']) {
		document.addEventListener(type, () => {
			update(state);
		});
	}

	return update;
}

function initLinks(keybinds: ReturnType<typeof initKeybinds>) {
	const screen = document.querySelector<HTMLElement>('[data-mode]');
	const statusLine = document.querySelector('#status-line');
	const modeEl = statusLine?.firstElementChild ?? null;
	const lineEl = statusLine?.lastElementChild ?? null;
	const shortcuts = menu.map(({ keys }) => keys);
	const shortcutSpans = menu.map(({ id }) =>
		Array.from(document.querySelectorAll<HTMLSpanElement>(`#${id} kbd span`))
	);

	runKeys(keybinds, {
		items: Array.from(
			document.querySelectorAll<HTMLElement>('#menu > li > :is(a, button)')
		),
		start: linksStart,
		step: (state, input) => stepLinks(shortcuts, state, input),
		open: (index) => {
			const { href } = menu[index];
			if (isInternal(href)) {
				window.location.assign(href);
			} else {
				openExternal(href);
			}
		},
		render: ({ mode, sequence }, focus) => {
			screen?.setAttribute('data-mode', mode);
			setText(modeEl, mode);
			setText(
				lineEl,
				`${mode === 'NORMAL' && typeof focus === 'number' ? focus + 1 : 1}:1`
			);
			for (let i = 0; i < shortcuts.length; i++) {
				const keys = shortcuts[i];
				const spans = shortcutSpans[i];
				for (let pos = 0; pos < spans.length; pos++) {
					const matched = pos < sequence.length && keys[pos] === sequence[pos];
					spans[pos].classList.toggle('bg-ctp-subtext0', matched);
					spans[pos].classList.toggle('text-paper', matched);
				}
			}
		}
	});
}

function initProjects(keybinds: ReturnType<typeof initKeybinds>) {
	const buttons = Array.from(
		document.querySelectorAll<HTMLButtonElement>('button[data-project-index]')
	);

	let shown = projectsStart.selected;

	const update = runKeys(keybinds, {
		items: buttons,
		start: projectsStart,
		step: (state, input) => stepProjects(projects.length, state, input),
		open: (index) => {
			const href = projects[index]?.links[0]?.url;
			if (href) {
				openExternal(href);
			}
		},
		render: ({ selected }) => {
			if (selected === shown) {
				return;
			}
			buttons[shown].setAttribute('aria-pressed', 'false');
			buttons[selected].setAttribute('aria-pressed', 'true');
			buttons[selected].parentElement?.scrollIntoView({ block: 'nearest' });
			shown = selected;
		}
	});

	for (let index = 0; index < buttons.length; index++) {
		buttons[index].addEventListener('click', () => {
			update({ ...projectsStart, selected: index });
		});
	}
}

const keybinds = initKeybinds();
if (document.querySelector('button[data-project-index]')) {
	initProjects(keybinds);
} else if (document.querySelector('#menu')) {
	initLinks(keybinds);
}

startPool();
void startStoryMap();
void startButterfly();
startPostHog();
