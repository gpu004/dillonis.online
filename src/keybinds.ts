import type { Html } from '@effect/ui/html';
import { menu } from './home';

const homeBindings = [
	['j / k', 'Move between menu items'],
	['Enter', 'Open the focused item'],
	['i', 'Enter insert mode'],
	['v', 'Enter visual mode'],
	['Esc / jj', 'Return to normal mode'],
	['n', 'Leave insert mode'],
	...menu.map(({ keys, id, label }) => [
		keys,
		id === 'email'
			? 'Compose email'
			: id === 'projects'
				? 'Go to Projects'
				: `Open ${label}`
	])
];

const projectBindings = [
	['j / k', 'Select the next or previous project'],
	['Enter / o', 'Open the selected project link'],
	['gg / G', 'Select the first or last project'],
	['Ctrl+o', 'Return home']
];

export function keybindsView<Msg>(
	h: Html.H<Msg>,
	open: boolean,
	isProjects: boolean,
	close: Msg
) {
	return h.dialog
		.modal(open)
		.attr('aria-labelledby', 'keybinds-title')
		.class(
			'keybinds m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-auto rounded border border-mode-color bg-ctp-mantle p-4 text-ctp-text shadow-xl sm:p-6'
		)
		.on('cancel', close)
		.on('close', close)
		.children(
			h.div
				.class('mb-4 flex items-center justify-between gap-4')
				.children(
					h.h2
						.id('keybinds-title')
						.class('text-xl font-semibold')
						.children('Keybinds'),
					h.button
						.attr('type', 'button')
						.class(
							'rounded border border-ctp-surface2 px-2 py-1 text-sm hover:bg-ctp-surface0 focus-visible:outline-mode-color'
						)
						.on('click', close)
						.children('Close')
				),
			h.dl
				.class('grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm sm:text-base')
				.children(
					...[
						['? / q / Esc', 'Close keybinds'],
						...(isProjects ? projectBindings : homeBindings)
					].flatMap(([keys, action]) => [
						h.dt.children(
							h.kbd.class('whitespace-nowrap text-ctp-blue').children(keys)
						),
						h.dd.children(action)
					])
				)
		);
}
