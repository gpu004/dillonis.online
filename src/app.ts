import { Head } from '@effect/ui';
import { Html, HtmlHead } from '@effect/ui/html';
import { Schema } from 'effect';
import { homeView } from './home';
import { keybindsView } from './keybinds';
import { homePath } from './menu-data';
import { Projects } from './projects';
import { SiteRoute } from './routes';

const Model = Schema.Struct({
	route: SiteRoute
});

export const App = Html.component({
	name: 'Site',
	props: Schema.Struct({ route: SiteRoute }),
	model: Model,
	message: Schema.Never
}).make({
	init: ($) => ({ route: $.props.route }),
	update: ($) => $.model,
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
	view: (h, { route }) => {
		const isHome = route._tag === 'Home';
		const isProjects = route._tag === 'Projects';
		const filename = SiteRoute.match(route, {
			Home: () => '~/index.html',
			Projects: () => '~/projects.md',
			NotFound: () => '~/404.html'
		});
		return h.div
			.key(route._tag)
			.attr('data-mode', 'NORMAL')
			.class(
				'flex h-dvh flex-col overflow-auto bg-ctp-base text-ctp-text scroll-pt-4 scroll-pb-12 scroll-smooth motion-reduce:scroll-auto'
			)
			.children(
				h.div.class('flex grow sm:gap-4').children(
					h.div
						.attr('aria-hidden', 'true')
						.class('sign-column w-[22px] shrink-0'),
					SiteRoute.match(route, {
						Home: () => homeView(h),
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
							.children('NORMAL'),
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
									.children('1:1')
							: isProjects
								? h.button
										.attr('type', 'button')
										.attr('aria-label', 'Keybinds')
										.attr('aria-haspopup', 'dialog')
										.class(
											'bg-ctp-surface0 px-3 py-0.5 text-ctp-text hover:bg-ctp-surface1 focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-mode-color'
										)
										.children('?')
								: null
					),
				route._tag !== 'NotFound' ? keybindsView(h, isProjects) : null
			);
	}
});
