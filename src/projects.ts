import { Component, UiSchema } from '@effect/ui';
import { Html, HtmlCommand, HtmlSubscription } from '@effect/ui/html';
import { Schema } from 'effect';
import { OpenLink } from './browser-commands';
import { projects } from './project-data';
import { homePath } from './routes';

const Model = Schema.Struct({
	selected: Schema.Int,
	lastG: Schema.NullOr(Schema.Number)
});

const Message = UiSchema.TaggedEnum({
	Selected: { index: Schema.Int },
	Opened: { index: Schema.Int },
	GoKeyPressed: { at: Schema.Number }
});

const row = Html.ref('project-row', 'li');

export const Projects = Html.component({
	name: 'Projects',
	model: Model,
	message: Message
}).make({
	init: () => ({ selected: 0, lastG: null }),
	update: {
		Selected: ($, { index }) => {
			const step = $.evolve({ selected: index, lastG: null });
			return index === $.model.selected
				? step
				: step.run(
						HtmlCommand.scrollIntoView(row.at(index), () => Component.noop, {
							block: 'nearest'
						})
					);
		},
		Opened: ($, { index }) => {
			const href = projects[index]?.links[0]?.url;
			const step = $.evolve({ lastG: null });
			return href ? step.run(OpenLink.make({ href })) : step;
		},
		GoKeyPressed: ($, { at }) => {
			if ($.model.lastG === null || at - $.model.lastG >= 500) {
				return $.evolve({ lastG: at });
			}
			const step = $.evolve({ selected: 0, lastG: null });
			return $.model.selected === 0
				? step
				: step.run(
						HtmlCommand.scrollIntoView(row.at(0), () => Component.noop, {
							block: 'nearest'
						})
					);
		}
	},
	subscriptions: ({ model }) => [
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
				if (
					ctrl ||
					alt ||
					meta ||
					editable ||
					composing ||
					defaultPrevented ||
					modal
				) {
					return;
				}
				if (key === 'j') {
					return Message.Selected({
						index: Math.min(model.selected + 1, projects.length - 1)
					});
				}
				if (key === 'k') {
					return Message.Selected({ index: Math.max(model.selected - 1, 0) });
				}
				if (key === 'G') {
					return Message.Selected({ index: projects.length - 1 });
				}
				if (key === 'g' && !repeat) {
					return Message.GoKeyPressed({ at: Date.now() });
				}
				if (key === 'o') {
					return Message.Opened({ index: model.selected });
				}
				if (key === 'Enter') {
					const active = document.activeElement;
					const index = active?.getAttribute('data-project-index');
					if (typeof index === 'string') {
						return Message.Opened({ index: Number(index) });
					}
					if (!active || active === document.body) {
						return Message.Opened({ index: model.selected });
					}
				}
			},
			{ preventDefault: true }
		)
	],
	view: (h, { selected }) =>
		h.main
			.id('main')
			.class(
				'mx-auto flex w-full min-w-0 max-w-5xl flex-col px-3 py-10 sm:px-8 lg:px-16 lg:py-12'
			)
			.children(
				h.header
					.id('projects-top')
					.class('mb-8 flex flex-col items-center gap-4 text-center')
					.children(
						h.h1
							.attr('aria-label', 'Projects')
							.class(
								'bg-mode-color px-3 py-1 text-lg font-semibold text-mode-foreground lg:text-[22px]'
							)
							.children('projects.md'),
						h.a
							.attr('href', homePath)
							.class('text-ctp-blue hover:underline lg:text-xl')
							.children('← home'),
						h.p
							.class('max-w-prose text-sm text-ctp-subtext1 sm:text-base')
							.children(
								'Open-source work in simulation, games, demos, and infrastructure.'
							)
					),
				h.section.attr('aria-labelledby', 'projects-heading').children(
					h.h2
						.id('projects-heading')
						.class('mb-4 text-lg font-semibold text-ctp-mauve lg:text-[22px]')
						.children('Open source projects'),
					h.ul.class('space-y-2').children(
						...projects.map((project, index) => {
							const active = selected === index;
							const titleId = `project-title-${index}`;
							return h.li
								.id(`project-row-${index}`)
								.key(project.name)
								.ref(row.at(index))
								.class(
									`relative scroll-mt-4 scroll-mb-4 transition-colors ${active ? 'bg-ctp-surface0' : 'hover:bg-ctp-surface0/50'}`
								)
								.children(
									h.button
										.attr('type', 'button')
										.attr('aria-labelledby', titleId)
										.attr('aria-pressed', String(active))
										.attr('data-project-index', String(index))
										.class(
											'absolute inset-0 w-full cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mode-color'
										)
										.on('click', Message.Selected({ index })),
									h.div
										.class(
											`flex w-full flex-col gap-2 border-l-2 py-4 pl-3 pr-2 text-left sm:px-4 ${active ? 'border-mode-color' : 'border-transparent'}`
										)
										.children(
											h.div
												.class(
													'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'
												)
												.children(
													h.div
														.class(
															'flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1'
														)
														.children(
															h.span
																.id(titleId)
																.class('text-lg font-semibold text-ctp-text')
																.children(project.name),
															h.span
																.class(
																	'text-[0.65rem] font-semibold uppercase tracking-wider text-ctp-overlay0'
																)
																.children(project.language)
														),
													project.stars
														? h.span
																.class(
																	'flex shrink-0 items-center gap-1 text-sm tabular-nums text-ctp-yellow'
																)
																.children(
																	h.span
																		.class(
																			'site-icon icon-star [--icon-size:12px]'
																		)
																		.attr('aria-hidden', 'true'),
																	project.stars
																)
														: null
												),
											h.p
												.class(
													'max-w-prose text-sm leading-relaxed text-ctp-subtext1'
												)
												.children(project.description),
											h.div
												.class(
													'flex flex-wrap items-center gap-x-3 gap-y-1 text-sm'
												)
												.children(
													...project.links.flatMap((link, linkIndex) => [
														h.a
															.attr('href', link.url)
															.attr('target', '_blank')
															.attr('rel', 'noopener noreferrer')
															.class(
																'relative inline-flex items-center gap-1 text-ctp-blue transition-colors hover:text-mode-color hover:underline'
															)
															.children(
																h.span
																	.class(
																		`site-icon ${link.label === 'GitHub' ? 'icon-github' : 'icon-external'} [--icon-size:12px]`
																	)
																	.attr('aria-hidden', 'true'),
																link.label
															),
														linkIndex < project.links.length - 1
															? h.span
																	.class('text-ctp-surface2')
																	.attr('aria-hidden', 'true')
																	.children('·')
															: null
													])
												)
										)
								);
						})
					)
				),
				h.p
					.id('projects-bottom')
					.class('mt-6 text-xs text-ctp-subtext1')
					.children(
						'j/k navigate · Enter open link · gg top · G bottom · ? keybinds'
					)
			)
});
