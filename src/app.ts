import { Head } from '@effect/ui';
import { Html, HtmlHead } from '@effect/ui/html';
import { Schema } from 'effect';
import { keybindsView } from './keybinds';
import { linksView } from './links';
import { homePath } from './menu-data';
import { blogView, designView, homeView, postView, storyView } from './pages';
import { posts } from './posts';
import { Projects } from './projects';
import { SiteRoute } from './routes';

type Route = typeof SiteRoute.Type;

const findPost = (route: Route) =>
	route._tag === 'Post'
		? posts.find(({ slug }) => slug === route.params.slug)
		: undefined;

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
	head: ({ model: { route } }) => {
		const post = findPost(route);
		const section = SiteRoute.match(route, {
			Home: () => null,
			Links: () => 'Links',
			Projects: () => 'Projects',
			Story: () => 'My story',
			Blog: () => 'Blog',
			Post: () => post?.title ?? '404',
			Design: () => 'Design',
			NotFound: () => '404'
		});
		return [
			HtmlHead.lang('en'),
			Head.title(section ? `${section} · tushar dahiya` : 'tushar dahiya'),
			...(post?.description
				? [HtmlHead.meta({ name: 'description', content: post.description })]
				: [])
		];
	},
	view: (h, { route }) => {
		const post = findPost(route);
		if (post) {
			return postView(h, post);
		}
		if (route._tag === 'Home') {
			return homeView(h);
		}
		if (route._tag === 'Story') {
			return storyView(h);
		}
		if (route._tag === 'Blog') {
			return blogView(h);
		}
		if (route._tag === 'Design') {
			return designView(h);
		}
		const isLinks = route._tag === 'Links';
		const isProjects = route._tag === 'Projects';
		const filename = isLinks
			? '~/links.html'
			: isProjects
				? '~/projects.md'
				: '~/404.html';
		return h.div
			.key(route._tag)
			.attr('data-mode', 'NORMAL')
			.class(
				'flex h-dvh flex-col overflow-auto bg-paper text-ctp-text scroll-pt-4 scroll-pb-12 scroll-smooth motion-reduce:scroll-auto'
			)
			.children(
				h.div
					.class('flex grow sm:gap-4')
					.children(
						h.div
							.attr('aria-hidden', 'true')
							.class('sign-column w-[22px] shrink-0'),
						isLinks
							? linksView(h)
							: isProjects
								? Projects(h, {})
								: h.main
										.class('mx-auto px-5 py-10 font-mono text-ctp-text')
										.children(
											h.h1('404'),
											h.p('Page not found'),
											h.a
												.attr('href', homePath)
												.class('text-ctp-blue hover:underline')
												.children('← home')
										)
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
						isLinks
							? h.span
									.class(
										'hidden bg-ctp-surface0 px-3 py-0.5 text-mode-color sm:block'
									)
									.children('Top')
							: null,
						isLinks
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
				isLinks || isProjects ? keybindsView(h, isProjects) : null
			);
	}
});
