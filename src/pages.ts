import type { View } from '@effect/ui';
import type { Html } from '@effect/ui/html';
import { Markdown } from '@effect/ui/html';
import { designs } from './design-data';
import { bio } from './intro-data';
import {
	blogHref,
	blogPath,
	designPath,
	homePath,
	isInternal,
	linksPath,
	menu,
	projectsPath,
	storyPath
} from './menu-data';
import { poolView } from './pool-view';
import type { Post } from './posts';
import { formatDate, postPath, posts } from './posts';
import { projects } from './project-data';
import { career, moves, stops, storyIntro } from './story-data';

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

type Section = 'Home' | 'Story' | 'Blog' | 'Post' | 'Design';

/** The frame around the introduction, the story, the blog and the designs. */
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
							navLink(storyPath, 'Story', section === 'Story'),
							navLink(blogHref, 'Blog', section === 'Blog'),
							navLink(designPath, 'Design', section === 'Design'),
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
								),
								h.p.children(
									h.a
										.attr('href', storyPath)
										.class(quietLink)
										.children('Read my whole story')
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

export function storyView<Msg>(h: Html.H<Msg>) {
	const prose =
		'space-y-4 text-pretty text-[17px] leading-relaxed text-ink-soft';
	const row = 'grid gap-x-6 gap-y-1 sm:grid-cols-[1fr_auto]';
	const title = 'text-2xl font-medium tracking-[-0.03em]';
	return pageView(
		h,
		'Story',
		h.div
			.class(`${column} mb-12 mt-12 sm:mt-16`)
			.children(
				h.h1.class(heading).children('My story'),
				h.div
					.class(`mt-6 max-w-[36rem] ${prose}`)
					.children(...storyIntro.map((paragraph) => h.p(paragraph)))
			),
		h.div.children(
			h.div
				.id('story-map')
				.class('story-map')
				.children(
					h.canvas
						.attr('role', 'img')
						.attr(
							'aria-label',
							'A map that follows the moves from Sonipat to New York, one stop at a time.'
						)
						.class('size-full')
				),
			h.ol.class(`story-stops ${column} pt-10`).children(
				...stops.map((stop, index) =>
					h.li
						.key(`${index}-${stop.city}`)
						.attr('data-stop', '')
						.class(
							`group border-t border-ink/10 pt-6 first:border-0 ${stop.story ? 'pb-20' : 'pb-10'}`
						)
						.children(
							h.div
								.class('story-card')
								.children(
									h.div
										.class(`${row} items-baseline`)
										.children(
											h.h2
												.class(
													`${title} text-ink-soft transition-colors duration-300 group-data-current:text-ink`
												)
												.children(stop.title ?? stop.city),
											h.p
												.class(`text-ink-soft ${factText}`)
												.children(
													stop.when
														? `${stop.region}, ${stop.when}`
														: stop.region
												)
										),
									stop.story
										? h.div
												.class(`mt-4 max-w-[36rem] ${prose}`)
												.children(
													...stop.story.map((paragraph) =>
														h.p.children(...highlighted(h, paragraph))
													)
												)
										: null
								)
						)
				)
			),
			h.p
				.attr('data-stop', '')
				.class(`${column} ${title} pb-24`)
				.children(`${moves} moves so far.`)
		),
		h.div.class(column).children(
			pageSection(
				h,
				'career',
				'The short version',
				h.ul.children(
					...career.map(({ place, role, when }) =>
						h.li
							.key(place)
							.class(
								`${row} border-t border-ink/10 py-3.5 text-[15px] leading-snug`
							)
							.children(
								h.div.children(
									h.p.class('font-medium').children(place),
									h.p.class('text-ink-soft').children(role)
								),
								h.p.class(`text-ink-soft ${factText}`).children(when)
							)
					)
				)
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

export function designView<Msg>(h: Html.H<Msg>) {
	return pageView(
		h,
		'Design',
		h.div
			.class(`${column} mt-16`)
			.children(
				h.h1.class(`mb-8 ${heading}`).children('Design'),
				designs.length === 0
					? h.p
							.class('text-[17px] text-ink-soft')
							.children('Nothing here yet. The first designs are on their way.')
					: null
			),
		h.ul.class('mx-auto w-full max-w-[72rem] space-y-16 px-6').children(
			...designs.map((design, index) => {
				const { title, alt, by, url, credits = [] } = design;
				return h.li.key(title).children(
					h.figure.children(
						'live' in design
							? h.div
									.id(design.live)
									.attr('role', 'img')
									.attr('aria-label', alt)
									.class(
										'relative aspect-[4/5] max-h-[85svh] w-full overflow-hidden rounded-sm bg-[#1a5cde] font-geist-mono sm:aspect-[16/10]'
									)
									.children(
										h.canvas.class('absolute inset-0 size-full'),
										h.canvas.class('absolute inset-0 size-full')
									)
							: h.img
									.attr('src', `/designs/${design.image}`)
									.attr('alt', alt)
									.attr('width', String(design.width))
									.attr('height', String(design.height))
									.attr('loading', index === 0 ? undefined : 'lazy')
									.class('mx-auto h-auto max-h-[85svh] w-auto rounded-sm'),
						h.figcaption
							.class(
								'mt-4 flex flex-wrap items-baseline justify-center gap-x-3 text-[15px]'
							)
							.children(
								url
									? outboundLink(h, url)
											.class(`font-medium ${quietLink}`)
											.children(title)
									: h.span.class('font-medium').children(title),
								by ? h.span.class('text-ink-soft').children(`by ${by}`) : null,
								'live' in design
									? h.button
											.id(`${design.live}-toggle`)
											.attr('type', 'button')
											.attr('hidden', '')
											.attr('aria-label', 'Pause animation')
											.class(
												`-my-2 py-2 font-geist-mono text-xs text-ink-soft hover:text-ink ${focusRing}`
											)
											.children('Pause')
									: null
							),
						credits.length > 0
							? h.p
									.class(
										'mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-center text-sm text-ink-soft'
									)
									.children(
										...credits.map((credit) =>
											outboundLink(h, credit.url)
												.key(credit.url)
												.class(quietLink)
												.children(credit.label)
										)
									)
							: null
					)
				);
			})
		)
	);
}
