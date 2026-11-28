import { Command, Head, Router, UiSchema } from '@effect/ui';
import { Html, HtmlHead, HtmlSubscription } from '@effect/ui/html';
import { Schema } from 'effect';
import { OpenLink } from './browser-commands';
import { homeView, menu, setMenuFocus } from './home';
import { keybindsView } from './keybinds';
import { Projects } from './projects';
import { homePath, projectsPath, SiteRoute } from './routes';

const Mode = Schema.Literals(['NORMAL', 'INSERT', 'VISUAL']);

const Model = Schema.Struct({
	route: SiteRoute,
	mode: Mode,
	menuIndex: Schema.NullOr(Schema.Int),
	sequence: Schema.String,
	lastJ: Schema.NullOr(Schema.Number),
	keybindsOpen: Schema.Boolean
});

const Message = UiSchema.TaggedEnum({
	Navigated: { route: SiteRoute },
	HomeRequested: {},
	KeybindsOpened: {},
	KeybindsClosed: {},
	MenuFocused: { index: Schema.Int },
	MenuMoved: { index: Schema.Int },
	ModeChanged: { mode: Mode, sequence: Schema.String },
	SequenceChanged: { sequence: Schema.String },
	ShortcutOpened: { href: Schema.String },
	ExitKeyPressed: { at: Schema.Number },
	Ignored: {}
});

function homeKey(model: typeof Model.Type, key: string, repeat: boolean) {
	const { mode, menuIndex, sequence } = model;
	const pressed = key.toLowerCase();

	if (mode !== 'NORMAL') {
		if (key === 'Escape' || (mode === 'INSERT' && pressed === 'n')) {
			return Message.ModeChanged({ mode: 'NORMAL', sequence: '' });
		}
		if (key === 'j' && !repeat) {
			return Message.ExitKeyPressed({ at: Date.now() });
		}
	}

	if (mode === 'INSERT') {
		if (key === 'Tab') {
			return;
		}
		if (key === 'Backspace') {
			return Message.SequenceChanged({ sequence: sequence.slice(0, -1) });
		}
		const next = sequence + pressed;
		const match = menu.find((item) => item.keys === next);
		if (match) {
			return Message.ShortcutOpened({ href: match.href });
		}
		if (menu.some((item) => item.keys.startsWith(next))) {
			return Message.SequenceChanged({ sequence: next });
		}
		return Message.Ignored();
	}

	if (mode !== 'NORMAL') {
		return;
	}
	if (key === 'j' || key === 'k') {
		const index =
			menuIndex === null
				? 0
				: Math.max(
						0,
						Math.min(menu.length, menuIndex + (key === 'j' ? 1 : -1))
					);
		return Message.MenuMoved({ index });
	}
	if (key === 'i') {
		return Message.ModeChanged({ mode: 'INSERT', sequence: '' });
	}
	if (pressed === 'v') {
		return Message.ModeChanged({ mode: 'VISUAL', sequence: '' });
	}
	if (menu.some((item) => item.keys.startsWith(pressed))) {
		return Message.ModeChanged({ mode: 'INSERT', sequence: pressed });
	}
}

export const App = Html.component({
	name: 'Site',
	props: Schema.Struct({ route: SiteRoute }),
	model: Model,
	message: Message
}).make({
	init: ($) => ({
		route: $.props.route,
		mode: 'NORMAL',
		menuIndex: null,
		sequence: '',
		lastJ: null,
		keybindsOpen: false
	}),
	update: {
		Navigated: ($, { route }) =>
			$.evolve({
				route,
				mode: 'NORMAL',
				sequence: '',
				menuIndex: null,
				lastJ: null,
				keybindsOpen: false
			}),
		HomeRequested: ($) =>
			$.run(Router.push(SiteRoute, SiteRoute.Home()).pipe(Command.asNoop)),
		KeybindsOpened: ($) => $.evolve({ keybindsOpen: true, lastJ: null }),
		KeybindsClosed: ($) => $.evolve({ keybindsOpen: false }),
		MenuFocused: ($, { index }) => $.evolve({ menuIndex: index }),
		MenuMoved: ($, { index }) =>
			$.evolve({ menuIndex: index }).run(setMenuFocus(index, true)),
		ModeChanged: ($, { mode, sequence }) => {
			const step = $.evolve({ mode, sequence, lastJ: null });
			return $.model.menuIndex === null
				? step
				: step.run(setMenuFocus($.model.menuIndex, mode === 'NORMAL'));
		},
		SequenceChanged: ($, { sequence }) => $.evolve({ sequence }),
		ShortcutOpened: ($, { href }) => {
			const step = $.evolve({
				mode: 'NORMAL',
				sequence: '',
				lastJ: null,
				menuIndex: null
			});
			return href === projectsPath
				? step.run(
						Router.push(SiteRoute, SiteRoute.Projects()).pipe(Command.asNoop)
					)
				: step.run(OpenLink.make({ href }));
		},
		ExitKeyPressed: ($, { at }) => {
			if ($.model.lastJ === null || at - $.model.lastJ >= 200) {
				return $.evolve({ lastJ: at });
			}
			return $.evolve({
				mode: 'NORMAL',
				sequence: '',
				lastJ: null,
				menuIndex: null
			});
		},
		Ignored: ($) => $.model
	},
	subscriptions: ({ model }) => [
		Router.subscription(SiteRoute, model.route, (route) =>
			Message.Navigated({ route })
		),
		model.route._tag !== 'NotFound' &&
			HtmlSubscription.onDocument(
				'keydown',
				({
					key,
					repeat,
					ctrl,
					alt,
					meta,
					editable,
					composing,
					defaultPrevented,
					modal
				}) => {
					if (alt || meta || editable || composing || defaultPrevented) {
						return;
					}
					if (model.keybindsOpen) {
						if (!ctrl && !repeat && (key === 'q' || key === '?')) {
							return Message.KeybindsClosed();
						}
						return;
					}
					if (modal) {
						return;
					}
					if (ctrl) {
						return model.route._tag === 'Projects' && key === 'o' && !repeat
							? Message.HomeRequested()
							: undefined;
					}
					if (key === '?') {
						return repeat ? undefined : Message.KeybindsOpened();
					}
					if (model.route._tag === 'Home') {
						return homeKey(model, key, repeat);
					}
				},
				{ preventDefault: true }
			)
	],
	head: ({ model: { route } }) => [
		HtmlHead.lang('en'),
		Head.title(
			SiteRoute.match(route, {
				Home: () => 'Tushar Dahiya',
				Projects: () => 'Projects · Tushar Dahiya',
				NotFound: () => '404 · Tushar Dahiya'
			})
		)
	],
	view: (h, { route, mode, sequence, menuIndex, keybindsOpen }) => {
		const isHome = route._tag === 'Home';
		const isProjects = route._tag === 'Projects';
		const filename = SiteRoute.match(route, {
			Home: () => '~/index.html',
			Projects: () => '~/projects.md',
			NotFound: () => '~/404.html'
		});
		return h.div
			.key(route._tag)
			.attr('data-mode', mode)
			.class(
				'flex h-dvh flex-col overflow-auto bg-ctp-base text-ctp-text scroll-pt-4 scroll-pb-12 scroll-smooth motion-reduce:scroll-auto'
			)
			.children(
				h.div.class('flex grow sm:gap-4').children(
					h.div
						.attr('aria-hidden', 'true')
						.class('sign-column w-[22px] shrink-0'),
					SiteRoute.match(route, {
						Home: () =>
							homeView(
								h,
								sequence,
								(index) => Message.MenuFocused({ index }),
								Message.KeybindsOpened()
							),
						Projects: () => Projects(h, {}),
						NotFound: () =>
							h.main
								.class('mx-auto px-5 py-10 font-mono text-ctp-text')
								.children(
									h.h1('404'),
									h.p('Page not found'),
									h.a
										.attr('href', homePath)
										.class('text-ctp-blue hover:underline')
										.children('← home')
								)
					})
				),
				h.footer
					.id('status-line')
					.class(
						'sticky bottom-0 z-10 flex shrink-0 items-stretch bg-ctp-mantle text-sm text-ctp-subtext1 sm:text-base lg:text-[22px]'
					)
					.children(
						h.span
							.class(
								'bg-mode-color px-2 py-0.5 font-semibold text-mode-foreground'
							)
							.children(mode),
						h.span
							.class('min-w-0 grow truncate px-2 py-0.5')
							.children(filename),
						h.span
							.class('hidden items-center gap-2 px-3 sm:flex')
							.children(
								isProjects
									? h.span
											.class('site-icon icon-markdown [--icon-size:18px]')
											.attr('aria-hidden', 'true')
									: h.img
											.attr('src', '/html5.svg')
											.attr('alt', '')
											.attr('width', '18'),
								isProjects ? 'markdown' : 'html'
							),
						isHome
							? h.span
									.class(
										'hidden bg-ctp-surface0 px-3 py-0.5 text-mode-color sm:block'
									)
									.children('Top')
							: null,
						isHome
							? h.span
									.class(
										'bg-mode-color px-2 py-0.5 text-mode-foreground sm:pl-8'
									)
									.children(
										`${mode === 'NORMAL' && menuIndex !== null ? menuIndex + 1 : 1}:1`
									)
							: isProjects
								? h.button
										.attr('type', 'button')
										.attr('aria-label', 'Keybinds')
										.attr('aria-haspopup', 'dialog')
										.class(
											'bg-ctp-surface0 px-3 py-0.5 text-ctp-text hover:bg-ctp-surface1 focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-mode-color'
										)
										.on('click', Message.KeybindsOpened())
										.children('?')
								: null
					),
				route._tag !== 'NotFound'
					? keybindsView(h, keybindsOpen, isProjects, Message.KeybindsClosed())
					: null
			);
	}
});
