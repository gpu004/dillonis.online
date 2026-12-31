import type { View } from '@effect/ui';
import type { Html } from '@effect/ui/html';
import { Markdown } from '@effect/ui/html';
import { bio } from './intro-data';
import {
	blogHref,
	blogPath,
	homePath,
	isInternal,
	linksPath,
	menu,
	projectsPath
} from './menu-data';
import { poolView } from './pool-view';
import type { Post } from './posts';
import { formatDate, postPath, posts } from './posts';
import { projects } from './project-data';

const focusRing =
	'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink';

const factText = 'font-geist-mono text-sm';

const column = 'mx-auto w-full max-w-[46rem] px-6';

const heading = 'text-balance text-4xl font-medium tracking-[-0.04em]';

const quietLink = `underline decoration-ink/25 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink ${focusRing}`;

/** Renders `*text*` brighter than the text around it. */
function highlighted<Msg>(h: Html.H<Msg>, text: string) {
	return text
		.split('*')
		.map((part, index) =>
			index % 2 === 1 ? h.span.class('text-ink').children(part) : part
		);
}

type Section = 'Home' | 'Blog' | 'Post';

/** The frame around the introduction and the blog. */
function pageView<Msg>(
	h: Html.H<Msg>,
	section: Section,
	...content: View.Children<Msg, never>
) {
	const navLink = (href: string, label: string, current: boolean) =>
		h.a
			.attr('href', href)
			.attr('aria-current', current ? 'page' : undefined)
			.attr('target', isInternal(href) ? undefined : '_blank')
			.attr('rel', isInternal(href) ? undefined : 'noopener noreferrer')
			.class(
				`-my-2 py-2 text-ink-soft transition-colors hover:text-ink aria-[current]:text-ink ${focusRing}`
			)
			.children(label);
	return h.div
		.key(section)
		.class('min-h-dvh overflow-x-clip bg-paper pb-24 font-sans text-ink')
		.children(
			h.header
				.class(
					`${column} flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 py-5 text-sm`
				)
				.children(
					h.a
						.attr('href', homePath)
						.class(`font-medium ${focusRing}`)
						.children('tushar dahiya'),
					h.nav
						.attr('aria-label', 'Main')
						.class('flex gap-4 sm:gap-6')
						.children(
							navLink(blogHref, 'Blog', section === 'Blog'),
							navLink(projectsPath, 'Projects', false),
							navLink(linksPath, 'Links', false)
						)
				),
			h.main.id('main').children(...content)
		);
}

function postList<Msg>(h: Html.H<Msg>, shown: ReadonlyArray<Post>) {
	return h.ul.children(
		...shown.map((post) =>
			h.li
				.key(post.slug)
				.class(
					'relative flex flex-col gap-x-8 gap-y-1 border-b border-ink/15 py-4 transition-colors duration-300 focus-within:border-ink hover:border-ink motion-reduce:transition-none sm:flex-row sm:items-baseline sm:justify-between'
				)
				.children(
					h.a
						.attr('href', postPath(post))
						.class(
							`text-lg tracking-tight after:absolute after:inset-0 ${focusRing}`
						)
						.children(post.title),
					h.time
						.attr('datetime', post.date)
						.class(`shrink-0 tabular-nums text-ink-soft ${factText}`)
						.children(formatDate(post.date))
				)
		)
	);
}

function outboundLink<Msg>(h: Html.H<Msg>, href: string) {
	return h.a
		.attr('href', href)
		.attr('target', '_blank')
		.attr('rel', 'noopener noreferrer');
}

function pageSection<Msg>(
	h: Html.H<Msg>,
	id: string,
	title: string,
	...content: View.Children<Msg, never>
) {
	return h.section
		.attr('aria-labelledby', id)
		.class('mt-16')
		.children(
			h.h2.id(id).class('mb-3 text-base font-medium').children(title),
			...content
		);
}

export function homeView<Msg>(h: Html.H<Msg>) {
	return pageView(
		h,
		'Home',
		poolView(h),
		h.div.class(`${column} mt-16 sm:mt-20`).children(
			h.div
				.class('grid gap-8 sm:grid-cols-[1fr_11rem] sm:gap-12')
				.children(
					h.div.children(
						h.h1.class(heading).children('Hi, I’m tushar dahiya'),
						h.div
							.class(
								'mt-6 space-y-4 text-pretty text-[17px] leading-relaxed text-ink-soft'
							)
							.children(
								...bio.map((paragraph) =>
									h.p.children(...highlighted(h, paragraph))
								)
							)
					),
					h.img
						.attr('src', '/tushar.webp')
						.attr(
							'alt',
							'Tushar smiling on a lawn in front of a stone building'
						)
						.attr('width', '1028')
						.attr('height', '1200')
						.class('h-auto w-44 rounded-sm sm:mt-2 sm:w-full')
				),
			posts.length > 0
				? pageSection(
						h,
						'recent',
						'Recent writing',
						postList(h, posts.slice(0, 3))
					)
				: null,
			pageSection(
				h,
				'work',
				'Things I’ve built',
				h.ul.children(
					...projects.slice(0, 5).map(({ name, description, links }) =>
						h.li
							.key(name)
							.class(
								'relative grid gap-x-6 gap-y-1 border-t border-ink/10 py-3.5 text-[15px] leading-snug transition-colors hover:border-ink sm:grid-cols-[10rem_1fr]'
							)
							.children(
								outboundLink(h, links[0].url)
									.class(
										`font-medium after:absolute after:inset-0 ${focusRing}`
									)
									.children(name),
								h.p.class('text-pretty text-ink-soft').children(description)
							)
					)
				),
				h.a
					.attr('href', projectsPath)
					.class(`mt-3 inline-block text-[15px] text-ink-soft ${quietLink}`)
					.children(`All ${projects.length} projects`)
			),
			pageSection(
				h,
				'elsewhere',
				'Elsewhere',
				h.ul
					.class('flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-ink-soft')
					.children(
						...menu
							.filter(({ id }) => id !== 'blog' && id !== 'projects')
							.map(({ id, label, href }) =>
								h.li
									.key(id)
									.children(
										outboundLink(h, href).class(quietLink).children(label)
									)
							)
					)
			),
			h.p
				.class('mt-16')
				.children(
					h.a
						.attr('href', linksPath)
						.class(
							`-my-2 inline-block py-2 text-ink-soft ${quietLink} ${factText}`
						)
						.children(':e links.html')
				)
		)
	);
}

export function blogView<Msg>(h: Html.H<Msg>) {
	return pageView(
		h,
		'Blog',
		h.div
			.class(`${column} mt-16`)
			.children(
				h.h1.class(`mb-8 ${heading}`).children('Blog'),
				posts.length > 0
					? postList(h, posts)
					: h.p
							.class('text-[17px] text-ink-soft')
							.children('Nothing here yet. The first posts are on their way.')
			)
	);
}

export function postView<Msg>(h: Html.H<Msg>, post: Post) {
	return pageView(
		h,
		'Post',
		h.div
			.class(`${column} mt-16`)
			.children(
				h.article.children(
					h.h1.class(heading).children(post.title),
					h.time
						.attr('datetime', post.date)
						.class(`mb-10 mt-4 block text-ink-soft ${factText}`)
						.children(formatDate(post.date)),
					Markdown.view(h, post.body).class('prose-post')
				),
				h.a
					.attr('href', blogPath)
					.class(`mt-16 inline-block text-ink-soft hover:text-ink ${focusRing}`)
					.children('← All posts')
			)
	);
}
