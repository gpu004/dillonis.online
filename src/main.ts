import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { homePath, menu, projectsPath } from './menu-data';
import { startPostHog } from './posthog';
import { projects } from './project-data';
import './app.css';

type Mode = 'NORMAL' | 'INSERT' | 'VISUAL';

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
	window.open(href, '_blank', 'noopener,noreferrer');
}

function initKeybinds() {
	const dialog = document.querySelector<HTMLDialogElement>('dialog.keybinds');
	if (!dialog) {
		return null;
	}

	let previousFocus: HTMLElement | null = null;

	const open = (trigger?: HTMLElement | null) => {
		if (dialog.open) {
			return;
		}
		const active = trigger ?? document.querySelector<HTMLElement>(':focus');
		previousFocus = active && active !== document.body ? active : null;
		dialog.showModal();
	};

	const close = () => {
		if (dialog.open) {
			dialog.close();
		}
	};

	dialog.addEventListener('close', () => {
		if (previousFocus?.isConnected) {
			previousFocus.focus();
		}
		previousFocus = null;
	});

	dialog.querySelector('button')?.addEventListener('click', close);

	for (const trigger of document.querySelectorAll<HTMLButtonElement>(
		'button[aria-haspopup="dialog"]'
	)) {
		trigger.addEventListener('click', () => {
			open(trigger);
		});
	}

	return {
		isOpen: () => dialog.open,
		open,
		close
	};
}

function initHome(keybinds: ReturnType<typeof initKeybinds>) {
	const screen = document.querySelector<HTMLElement>('[data-mode]');
	const statusLine = document.querySelector('#status-line');
	const modeEl = statusLine?.firstElementChild ?? null;
	const lineEl = statusLine?.lastElementChild ?? null;
	const menuItems = Array.from(
		document.querySelectorAll<HTMLElement>('#main > ul > li > :is(a, button)')
	);
	const shortcutSpans = menu.map(({ id }) =>
		Array.from(document.querySelectorAll<HTMLSpanElement>(`#${id} kbd span`))
	);

	let mode: Mode = 'NORMAL';
	let menuIndex: number | null = null;
	let sequence = '';
	let lastJ: number | null = null;

	const render = () => {
		if (screen) {
			screen.setAttribute('data-mode', mode);
		}
		if (modeEl) {
			modeEl.textContent = mode;
		}
		if (lineEl) {
			lineEl.textContent = `${mode === 'NORMAL' && menuIndex !== null ? menuIndex + 1 : 1}:1`;
		}
		for (let i = 0; i < menu.length; i++) {
			const keys = menu[i].keys;
			const spans = shortcutSpans[i];
			for (let pos = 0; pos < spans.length; pos++) {
				const matched = pos < sequence.length && keys[pos] === sequence[pos];
				spans[pos].classList.toggle('bg-ctp-subtext0', matched);
				spans[pos].classList.toggle('text-ctp-base', matched);
			}
		}
	};

	const setMode = (nextMode: Mode, nextSequence: string) => {
		mode = nextMode;
		sequence = nextSequence;
		lastJ = null;
		render();
		if (menuIndex !== null) {
			if (mode === 'NORMAL') {
				menuItems[menuIndex]?.focus();
			} else {
				menuItems[menuIndex]?.blur();
			}
		}
	};

	for (let index = 0; index < menuItems.length; index++) {
		menuItems[index].addEventListener('focus', () => {
			menuIndex = index;
			render();
		});
	}

	document.addEventListener('keydown', (event) => {
		if (
			event.altKey ||
			event.metaKey ||
			event.isComposing ||
			event.defaultPrevented ||
			isEditable(event.target)
		) {
			return;
		}

		const { key, repeat, ctrlKey } = event;

		if (keybinds?.isOpen()) {
			if (!ctrlKey && !repeat && (key === 'q' || key === '?')) {
				event.preventDefault();
				keybinds.close();
			}
			return;
		}

		if (ctrlKey) {
			return;
		}

		if (key === '?') {
			if (!repeat) {
				event.preventDefault();
				lastJ = null;
				keybinds?.open();
			}
			return;
		}

		const pressed = key.toLowerCase();

		if (mode !== 'NORMAL') {
			if (key === 'Escape' || (mode === 'INSERT' && pressed === 'n')) {
				event.preventDefault();
				setMode('NORMAL', '');
				return;
			}
			if (key === 'j' && !repeat) {
				event.preventDefault();
				const now = Date.now();
				if (lastJ === null || now - lastJ >= 200) {
					lastJ = now;
				} else {
					mode = 'NORMAL';
					sequence = '';
					lastJ = null;
					menuIndex = null;
					render();
				}
				return;
			}
		}

		if (mode === 'INSERT') {
			if (key === 'Tab') {
				return;
			}
			event.preventDefault();
			if (key === 'Backspace') {
				sequence = sequence.slice(0, -1);
				render();
				return;
			}
			const next = sequence + pressed;
			const match = menu.find((item) => item.keys === next);
			if (match) {
				mode = 'NORMAL';
				sequence = '';
				lastJ = null;
				menuIndex = null;
				render();
				if (match.href === projectsPath) {
					window.location.assign(projectsPath);
				} else {
					openExternal(match.href);
				}
				return;
			}
			if (menu.some((item) => item.keys.startsWith(next))) {
				sequence = next;
				render();
			}
			return;
		}

		if (mode !== 'NORMAL') {
			return;
		}

		if (key === 'j' || key === 'k') {
			event.preventDefault();
			menuIndex =
				menuIndex === null
					? 0
					: Math.max(
							0,
							Math.min(menu.length, menuIndex + (key === 'j' ? 1 : -1))
						);
			render();
			menuItems[menuIndex]?.focus();
			return;
		}

		if (key === 'i') {
			event.preventDefault();
			setMode('INSERT', '');
			return;
		}

		if (pressed === 'v') {
			event.preventDefault();
			setMode('VISUAL', '');
			return;
		}

		if (menu.some((item) => item.keys.startsWith(pressed))) {
			event.preventDefault();
			setMode('INSERT', pressed);
		}
	});
}

function initProjects(keybinds: ReturnType<typeof initKeybinds>) {
	const buttons = Array.from(
		document.querySelectorAll<HTMLButtonElement>('button[data-project-index]')
	);
	const rows = buttons.map((button) => button.parentElement);
	const borders = rows.map(
		(row) => row?.querySelector<HTMLElement>(':scope > div') ?? null
	);

	let selected = 0;
	let lastG: number | null = null;

	const select = (index: number) => {
		const changed = index !== selected;
		selected = index;
		lastG = null;
		for (let i = 0; i < buttons.length; i++) {
			const active = i === selected;
			buttons[i].setAttribute('aria-pressed', String(active));
			rows[i]?.classList.toggle('bg-ctp-surface0', active);
			rows[i]?.classList.toggle('hover:bg-ctp-surface0/50', !active);
			borders[i]?.classList.toggle('border-mode-color', active);
			borders[i]?.classList.toggle('border-transparent', !active);
		}
		if (changed) {
			rows[selected]?.scrollIntoView({ block: 'nearest' });
		}
	};

	const openProject = (index: number) => {
		lastG = null;
		const href = projects[index]?.links[0]?.url;
		if (href) {
			openExternal(href);
		}
	};

	for (let index = 0; index < buttons.length; index++) {
		buttons[index].addEventListener('click', () => {
			select(index);
		});
	}

	document.addEventListener('keydown', (event) => {
		if (
			event.altKey ||
			event.metaKey ||
			event.isComposing ||
			event.defaultPrevented ||
			isEditable(event.target)
		) {
			return;
		}

		const { key, repeat, ctrlKey } = event;

		if (keybinds?.isOpen()) {
			if (!ctrlKey && !repeat && (key === 'q' || key === '?')) {
				event.preventDefault();
				keybinds.close();
			}
			return;
		}

		if (ctrlKey) {
			if (key === 'o' && !repeat) {
				event.preventDefault();
				window.location.assign(homePath);
			}
			return;
		}

		if (key === '?') {
			if (!repeat) {
				event.preventDefault();
				keybinds?.open();
			}
			return;
		}

		if (key === 'j') {
			event.preventDefault();
			select(Math.min(selected + 1, projects.length - 1));
			return;
		}

		if (key === 'k') {
			event.preventDefault();
			select(Math.max(selected - 1, 0));
			return;
		}

		if (key === 'G') {
			event.preventDefault();
			select(projects.length - 1);
			return;
		}

		if (key === 'g' && !repeat) {
			event.preventDefault();
			const now = Date.now();
			if (lastG === null || now - lastG >= 500) {
				lastG = now;
			} else {
				select(0);
			}
			return;
		}

		if (key === 'o') {
			event.preventDefault();
			openProject(selected);
			return;
		}

		if (key === 'Enter') {
			const active = document.activeElement;
			const indexAttr = active?.getAttribute('data-project-index');
			if (typeof indexAttr === 'string') {
				event.preventDefault();
				openProject(Number(indexAttr));
			} else if (!active || active === document.body) {
				event.preventDefault();
				openProject(selected);
			}
		}
	});
}

const keybinds = initKeybinds();
if (document.querySelector('button[data-project-index]')) {
	initProjects(keybinds);
} else if (document.querySelector('#main > ul')) {
	initHome(keybinds);
}

if (import.meta.env.VITE_VERCEL_ENV) {
	inject({ mode: 'production' });
	injectSpeedInsights();
}

void startPostHog();
