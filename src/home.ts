import { Component } from '@effect/ui';
import { Html, HtmlCommand } from '@effect/ui/html';
import { asciiText, mobileAsciiText } from './ascii';
import { projectsPath } from './routes';

export const menu = [
	{
		id: 'github',
		label: 'GitHub',
		keys: 'ggh',
		href: 'https://github.com/gpu004',
		color: 'group-hover:text-[#2dba4e] group-focus/link:text-[#2dba4e]'
	},
	{
		id: 'twitter',
		label: 'X (Twitter)',
		keys: 'gx',
		href: 'https://x.com/gpu004',
		color: 'group-hover:text-[#1D9BF0] group-focus/link:text-[#1D9BF0]'
	},
	{
		id: 'blog',
		label: 'Blog',
		keys: 'gb',
		href: 'https://tushard.bearblog.dev/blog/',
		color: 'group-hover:text-[#f97316] group-focus/link:text-[#f97316]'
	},
	{
		id: 'youtube',
		label: 'YouTube',
		keys: 'gyt',
		href: 'https://www.youtube.com/@bobo5',
		color: 'group-hover:text-[#FF1A1A] group-focus/link:text-[#FF1A1A]'
	},
	{
		id: 'linkedin',
		label: 'LinkedIn',
		keys: 'gli',
		href: 'https://www.linkedin.com/in/dahiya-tushar/',
		color: 'group-hover:text-[#0a66c2] group-focus/link:text-[#0a66c2]'
	},
	{
		id: 'projects',
		label: 'Open Source Projects',
		keys: 'gop',
		href: projectsPath,
		color: 'group-hover:text-ctp-peach group-focus/link:text-ctp-peach'
	},
	{
		id: 'email',
		label: 'Contact Me',
		keys: 'gcm',
		href: 'mailto:tushardzig@gmail.com',
		color: 'group-hover:text-ctp-mauve group-focus/link:text-ctp-mauve'
	}
];

const menuLink = Html.ref('menu-link', 'a');
const keybindsButton = Html.ref('keybinds-button', 'button');
const noop = () => Component.noop;

export function setMenuFocus(index: number, focused: boolean) {
	const command = focused ? HtmlCommand.focus : HtmlCommand.blur;
	return index === menu.length
		? command(keybindsButton, noop)
		: command(menuLink.at(index), noop);
}

const menuRow =
	'group/link flex min-h-10 w-full items-center justify-between gap-3 rounded-sm px-2 py-2 text-left hover:bg-ctp-surface0 focus-visible:bg-ctp-surface0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mode-color';

export function homeView<Msg>(
	h: Html.H<Msg>,
	sequence: string,
	focused: (index: number) => Msg,
	openKeybinds: Msg
) {
	return h.main
		.id('main')
		.class(
			'mx-auto flex w-full min-w-0 flex-col items-center gap-5 px-2 pt-14 sm:px-4 lg:pt-20'
		)
		.children(
			h.h1.class('sr-only').children('Tushar Dahiya'),
			h.pre
				.attr('aria-hidden', 'true')
				.class('text-[clamp(8px,2.56vw,10px)] leading-none lg:hidden')
				.children(mobileAsciiText.trimEnd().slice(1)),
			h.pre
				.attr('aria-hidden', 'true')
				.class('hidden text-base leading-none lg:block')
				.children(asciiText.trimEnd().slice(1)),
			h.p
				.class(
					'bg-mode-color p-3 text-center text-xl font-semibold text-mode-foreground lg:text-3xl'
				)
				.children('software engineer'),
			h.ul
				.class(
					'mb-8 mt-2 flex w-full max-w-[40rem] flex-col gap-1 lg:mt-8 lg:gap-2 lg:text-[22px]'
				)
				.children(
					...menu.map(({ id, label, keys, href, color }, index) =>
						h.li.key(id).children(
							h.a
								.id(id)
								.ref(menuLink.at(index))
								.class(menuRow)
								.attr('href', href)
								.attr('target', href === projectsPath ? undefined : '_blank')
								.attr(
									'rel',
									href === projectsPath ? undefined : 'noopener noreferrer'
								)
								.on('focus', focused(index))
								.children(
									h.span
										.class('flex flex-row gap-4 items-center')
										.children(
											h.span
												.class(`site-icon icon-${id} ${color}`)
												.attr('aria-hidden', 'true'),
											label
										),
									h.kbd
										.class('shrink-0 text-ctp-subtext1')
										.children(
											...Array.from(keys, (char, position) =>
												h.span
													.class(
														position < sequence.length &&
															char === sequence[position]
															? 'bg-ctp-subtext0 text-ctp-base'
															: ''
													)
													.children(char)
											)
										)
								)
						)
					),
					h.li.key('keybinds').children(
						h.button
							.ref(keybindsButton)
							.attr('type', 'button')
							.attr('aria-haspopup', 'dialog')
							.class(menuRow)
							.on('focus', focused(menu.length))
							.on('click', openKeybinds)
							.children(
								h.span
									.class('flex items-center gap-4')
									.children(
										h.span
											.class('site-icon icon-keybinds')
											.attr('aria-hidden', 'true'),
										'Keybinds'
									),
								h.kbd.class('text-ctp-subtext1').children('?')
							)
					)
				)
		);
}
