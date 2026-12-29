import type { View } from '@effect/ui';
import type { Html } from '@effect/ui/html';
import { Markdown } from '@effect/ui/html';
import { bio, quote } from './intro-data';
import {
	blogHref,
	blogPath,
	homePath,
	isInternal,
	linksPath,
	projectsPath
} from './menu-data';
import type { Post } from './posts';
import { formatDate, postPath, posts } from './posts';

const focusRing =
	'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink';

const factText = 'font-geist-mono text-sm';

/** The marks a backstroke swimmer passes in a 50 m pool, in metres. */
const poolMarks = [
	{ at: 50, name: 'wall', above: true },
	{ at: 45, name: 'flags', above: false },
	{ at: 15, name: 'surface', above: true },
	{ at: 0, name: 'start', above: false }
];

function poolHeading<Msg>(h: Html.H<Msg>) {
	return h.h1.class('fade-in mt-20 sm:mt-28').children(
		h.span
			.class('block text-2xl tracking-tight text-ink-soft sm:text-4xl')
			.children('Hi, I’m'),
		' ',
		h.span
			.class(
				'pool -ml-[0.035em] block text-[20vw] lg:text-[min(14vw,12.5rem)] font-medium tracking-[-0.06em]'
			)
			.children(
				...poolMarks.map(({ at, name, above }) =>
					h.span
						.attr('aria-hidden', 'true')
						.attr('data-mark', `${at} m ${name}`)
						.attr('style', `--at: ${at}`)
						.class(
							`pool-line pool-mark ${above ? 'pool-mark-above' : 'pool-mark-below'}`
						)
				),
				h.span.class('relative block lg:inline').children('tushar'),
				' ',
				h.span.class('relative block lg:inline').children('dahiya')
			)
	);
}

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
		.class(
			'flex min-h-dvh flex-col overflow-x-clip bg-paper font-sans text-ink'
		)
		.children(
			h.div
				.class(
					`mx-auto w-full px-6 pb-24 pt-8 sm:px-10 ${section === 'Home' ? 'max-w-[80rem]' : 'max-w-[48rem]'}`
				)
				.children(
					h.header
						.class(
							`flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 text-sm ${section === 'Home' ? 'fade-in' : ''}`
						)
						.children(
							h.a
								.attr('href', homePath)
								.class(`font-medium ${focusRing}`)
								.children('tushar dahiya'),
							h.nav
								.attr('aria-label', 'Main')
								.class(`flex gap-6`)
								.children(
									navLink(blogHref, 'Blog', section === 'Blog'),
									navLink(projectsPath, 'Projects', false),
									navLink(linksPath, 'Links', false)
								)
						),
					h.main
						.id('main')
						.class('mt-16 sm:mt-24')
						.children(...content)
				)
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
							`text-xl after:absolute tracking-tight after:absolute after:inset-0 ${focusRing}`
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

export function homeView<Msg>(h: Html.H<Msg>) {
	return pageView(
		h,
		'Home',
		poolHeading(h),
		h.div
			.class(
				'fade-in mt-24 grid gap-x-12 gap-y-24 [animation-delay:80ms] sm:mt-32 sm:gap-y-32 lg:grid-cols-12'
			)
			.children(
				h.blockquote
					.class(
						'text-balance text-4xl font-medium leading-[1.05] tracking-[-0.045em] sm:text-6xl lg:col-span-7 lg:col-start-6 lg:text-7xl'
					)
					.children(quote),
				h.img
					.attr('src', '/tushar.webp')
					.attr('alt', 'Tushar smiling on a lawn in front of a stone building')
					.attr('width', '1028')
					.attr('height', '1200')
					.class(
						'h-auto w-full grayscale transition duration-500 hover:grayscale-0 motion-reduce:transition-none lg:col-span-5 lg:col-start-1'
					),
				h.div
					.class(
						'space-y-8 text-2xl leading-snug tracking-[-0.02em] text-ink-soft sm:text-3xl sm:leading-snug lg:col-span-7'
					)
					.children(
						...bio.map((paragraph) =>
							h.p.children(...highlighted(h, paragraph))
						)
					)
			),
		posts.length > 0
			? h.section
					.attr('aria-labelledby', 'recent')
					.class('mt-20')
					.children(
						h.h2
							.id('recent')
							.class('mb-6 text-2xl font-medium tracking-tight')
							.children('Recent writing'),
						postList(h, posts.slice(0, 3))
					)
			: null,
		h.p
			.class('mt-20')
			.children(
				h.a
					.attr('href', linksPath)
					.class(
						`-my-2 inline-block py-2 text-ink-soft underline decoration-ink/25 underline-offset-4 hover:text-ink hover:decoration-ink ${factText} ${focusRing}`
					)
					.children(':e links.html')
			)
	);
}

export function blogView<Msg>(h: Html.H<Msg>) {
	return pageView(
		h,
		'Blog',
		h.h1
			.class('mb-12 text-6xl font-medium tracking-[-0.05em] sm:text-7xl')
			.children('Blog'),
		posts.length > 0
			? postList(h, posts)
			: h.p
					.class('text-xl text-ink-soft')
					.children('Nothing here yet. The first posts are on their way.')
	);
}

export function postView<Msg>(h: Html.H<Msg>, post: Post) {
	return pageView(
		h,
		'Post',
		h.article.children(
			h.h1
				.class(
					'text-balance text-4xl font-medium leading-[1.05] tracking-[-0.045em] sm:text-6xl'
				)
				.children(post.title),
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
	);
}
