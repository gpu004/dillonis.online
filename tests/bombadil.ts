import { always } from '@antithesishq/bombadil';
import {
	actions,
	extract,
	registerCustomAction,
	weighted
} from '@antithesishq/bombadil/browser';
import {
	clicks,
	navigation,
	scroll
} from '@antithesishq/bombadil/browser/defaults/actions';
import { handle } from '../src/menu-data.ts';
import { projects } from '../src/project-data.ts';

export {
	noConsoleErrors,
	noHttpErrorCodes,
	noUncaughtExceptions,
	noUnhandledPromiseRejections
} from '@antithesishq/bombadil/browser/defaults/properties';

const menuIds = [
	'github',
	'twitter',
	'blog',
	'youtube',
	'linkedin',
	'projects',
	'email'
];
const projectCount = projects.length;

const page = extract(({ document, window, lastAction }) => {
	const screen = document.querySelector('[data-mode]');
	// Home and the blog scroll the document. The other pages scroll inside it.
	const scroller = screen ?? document.documentElement;
	const active = document.activeElement;
	const items = Array.from(
		document.querySelectorAll('#menu > li > :is(a, button)')
	);
	const rows = Array.from(
		document.querySelectorAll('button[data-project-index]')
	);
	return {
		path: window.location.pathname,
		mode: screen?.getAttribute('data-mode') ?? null,
		status:
			document.querySelector('#status-line')?.firstElementChild?.textContent ??
			null,
		line:
			document.querySelector('#status-line')?.lastElementChild?.textContent ??
			null,
		menu: items.filter((item) => item.tagName === 'A').map((item) => item.id),
		menuSize: items.length,
		focused: active ? items.indexOf(active) : -1,
		dialogOpen: document.querySelector('dialog[open]') !== null,
		highlight:
			Array.from(document.querySelectorAll('#projects span.bg-ctp-subtext0'))
				.map((span) => span.textContent)
				.join('') || null,
		rows: rows.length,
		selected: rows
			.filter((row) => row.getAttribute('aria-pressed') === 'true')
			.map((row) => Number(row.getAttribute('data-project-index'))),
		overflow: scroller.scrollWidth - scroller.clientWidth,
		heading: document.querySelector('h1')?.textContent ?? '',
		action:
			lastAction && typeof lastAction === 'object' && 'Custom' in lastAction
				? lastAction.Custom
				: null
	};
});

export const routeShowsItsContent = always(() => {
	const { path, menu, rows, heading } = page.current;
	if (path === '/') {
		return heading === 'Hi, I’m tushar dahiya';
	}
	if (path.startsWith('/story')) {
		return heading === 'My story';
	}
	if (path === '/blog') {
		return heading === 'Blog';
	}
	if (path === '/design') {
		return heading === 'Design';
	}
	if (path.startsWith('/blog/')) {
		return heading !== '' && heading !== '404';
	}
	if (path === '/links') {
		return menu.join(',') === menuIds.join(',') && rows === 0;
	}
	if (path === '/projects') {
		return menu.length === 0 && rows === projectCount;
	}
	return false;
});

export const modeMatchesStatusLine = always(() => {
	const { path, mode, status } = page.current;
	if (path !== '/links' && path !== '/projects') {
		return mode === null && status === null;
	}
	return (
		(mode === 'NORMAL' || mode === 'INSERT' || mode === 'VISUAL') &&
		mode === status
	);
});

export const projectsKeepOneSelection = always(() => {
	const { path, selected } = page.current;
	return (
		path !== '/projects' ||
		(selected.length === 1 &&
			selected.every((index) => index >= 0 && index < projectCount))
	);
});

export const contentFitsViewport = always(() => page.current.overflow <= 1);

const keyboardName = 'vimKeys';
type Expectation = {
	path?: string;
	mode?: string;
	selected?: number;
	focused?: number;
	highlight?: string | null;
	href?: string;
	dialogOpen?: boolean;
};

const keys = registerCustomAction(
	keyboardName,
	async (document, window, sequence: Array<string>, expected: Expectation) => {
		const openDescriptor = Object.getOwnPropertyDescriptor(window, 'open');
		const opened: Array<string> = [];
		if (expected.href !== undefined) {
			if (sequence.includes('Enter')) {
				document.querySelector<HTMLElement>(':focus')?.blur();
			}
			window.open = (url) => {
				opened.push(String(url));
				return null;
			};
		}
		try {
			for (const key of sequence) {
				(document.activeElement ?? document.body).dispatchEvent(
					new KeyboardEvent('keydown', {
						key: key === 'Ctrl+o' ? 'o' : key,
						shiftKey: key === 'G' || key === '?',
						ctrlKey: key === 'Ctrl+o',
						bubbles: true,
						cancelable: true
					})
				);
			}
			await new Promise<void>((resolve) => {
				window.setTimeout(resolve, 60);
			});
			if (expected.href !== undefined && opened.join(',') !== expected.href) {
				throw new Error(
					`Expected shortcut to open ${expected.href}, got ${opened.join(',')}`
				);
			}
		} finally {
			if (expected.href !== undefined && openDescriptor) {
				Object.defineProperty(window, 'open', openDescriptor);
			}
		}
	}
);

export const vimKeysDoWhatTheyAdvertise = always(() => {
	const current = page.current;
	if (current.action?.name !== keyboardName) {
		return true;
	}
	const args =
		'arguments' in current.action
			? current.action.arguments
			: current.action.args;
	// The browser trace serializes Custom's args as arguments in Bombadil 0.8.
	const expected: unknown = Array.isArray(args) ? args[1] : undefined;
	if (
		typeof expected !== 'object' ||
		expected === null ||
		Array.isArray(expected)
	) {
		return false;
	}
	return (
		(!('path' in expected) || current.path === expected.path) &&
		(!('mode' in expected) || current.mode === expected.mode) &&
		(!('focused' in expected) ||
			(current.focused === expected.focused &&
				current.line === `${current.focused + 1}:1`)) &&
		(!('selected' in expected) || current.selected[0] === expected.selected) &&
		(!('highlight' in expected) || current.highlight === expected.highlight) &&
		(!('dialogOpen' in expected) || current.dialogOpen === expected.dialogOpen)
	);
});

const keyboard = actions(() => {
	const { path, mode, focused, highlight, selected, menuSize, dialogOpen } =
		page.current;
	if (dialogOpen) {
		return [
			keys(['q'], { dialogOpen: false }),
			keys(['?'], { dialogOpen: false })
		];
	}
	if (path !== '/links' && path !== '/projects') {
		return [];
	}
	if (path === '/projects') {
		const index = selected[0] ?? 0;
		return [
			keys(['j'], { selected: Math.min(index + 1, projectCount - 1) }),
			keys(['k'], { selected: Math.max(index - 1, 0) }),
			keys(['G'], { selected: projectCount - 1 }),
			keys(['?'], { dialogOpen: true }),
			keys(['Ctrl+o'], { path: '/' }),
			keys(['g', 'g'], { selected: 0 }),
			keys(['G', 'o'], {
				selected: projectCount - 1,
				href: projects.at(-1)?.links[0]?.url ?? ''
			}),
			keys(['g', 'g', 'Enter'], {
				selected: 0,
				href: `https://github.com/${handle}/openchaos`
			})
		];
	}
	if (mode === 'NORMAL') {
		return [
			keys(['j'], { focused: Math.min(focused + 1, menuSize - 1) }),
			keys(['k'], { focused: Math.max(focused - 1, 0) }),
			keys(['i'], { mode: 'INSERT' }),
			keys(['?'], { dialogOpen: true }),
			keys(['v'], { mode: 'VISUAL' }),
			keys(['g'], { mode: 'INSERT', highlight: 'g' }),
			keys(['g', 'o', 'p'], { path: '/projects', mode: 'NORMAL' }),
			keys(['g', 'g', 'h'], {
				mode: 'NORMAL',
				href: `https://github.com/${handle}`
			})
		];
	}
	if (mode === 'INSERT') {
		return [
			keys(['Backspace'], {
				mode: 'INSERT',
				highlight: highlight?.slice(0, -1) || null
			}),
			keys(['Escape'], { mode: 'NORMAL', highlight: null }),
			keys(['n'], { mode: 'NORMAL', highlight: null }),
			keys(['j', 'j'], { mode: 'NORMAL', highlight: null }),
			...(highlight === 'g'
				? [
						keys(['Escape', 'g', 'o', 'p'], {
							path: '/projects',
							mode: 'NORMAL'
						})
					]
				: [])
		];
	}
	return [
		keys(['Escape'], { mode: 'NORMAL' }),
		keys(['j', 'j'], { mode: 'NORMAL' })
	];
});

export const explore = weighted([
	[8, keyboard],
	[2, clicks],
	[2, navigation],
	[1, scroll]
]);
