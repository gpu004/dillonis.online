import type { Html } from '@effect/ui/html';
import { quote } from './intro-data';

/*
 * The pool is seen from above and drawn in metres: three lanes, each 2.5 m
 * wide. `src/pool.ts` paints the water and moves the swimmer.
 */

const skin = '#a8714b';

/** Swims towards +x, face up. His arms are posed again on every frame. */
function swimmer<Msg>(h: Html.H<Msg>) {
	const limb = (points: string, width: number) =>
		h.polyline
			.attr('points', points)
			.attr('fill', 'none')
			.attr('stroke', skin)
			.attr('stroke-width', String(width))
			.attr('stroke-linecap', 'round')
			.attr('stroke-linejoin', 'round');
	return h.svg.id('swimmer').attr('viewBox', '-1.5 -1 3 2').children(
		limb('-.2,-.08 -.55,-.1 -.92,-.07', 0.13).attr('data-leg', ''),
		limb('-.2,.08 -.55,.1 -.92,.07', 0.13).attr('data-leg', ''),
		h.path
			.attr(
				'd',
				'M.46-.2C.5-.1.5.1.46.2C.3.24.05.15-.12.15V-.15C.05-.15.3-.24.46-.2Z'
			)
			.attr('fill', skin),
		h.path
			.attr('d', 'M-.02-.15C-.12-.17-.24-.17-.3-.16V.16C-.24.17-.12.17-.02.15Z')
			.attr('fill', '#17191f'),
		limb('.42,0 .56,0', 0.12),
		limb('.42,-.2 .75,-.24 1.04,-.17', 0.095).attr('data-arm', ''),
		limb('.42,.2 .12,.3 -.18,.25', 0.095).attr('data-arm', ''),
		h.circle
			.attr('cx', '.62')
			.attr('cy', '0')
			.attr('r', '.13')
			.attr('fill', skin),
		// Beard, cap, goggles.
		h.path
			.attr('d', 'M.58-.123A.13.13 0 0 0 .58.123C.54.06.54-.06.58-.123Z')
			.attr('fill', '#17191f'),
		h.path
			.attr('d', 'M.67-.125A.14.14 0 0 1 .67.125C.7.05.7-.05.67-.125Z')
			.attr('fill', '#ff5a36')
			.attr('stroke', '#ff5a36')
			.attr('stroke-width', '.03'),
		h.path
			.attr('d', 'M.645-.09V-.025M.645.025V.09')
			.attr('stroke', '#17191f')
			.attr('stroke-width', '.05')
			.attr('stroke-linecap', 'round')
	);
}

/** Lies in an inner tube with a book, and never gets anywhere. */
function genius<Msg>(h: Html.H<Msg>) {
	const ring = (color: string) =>
		h.circle
			.attr('r', '.56')
			.attr('fill', 'none')
			.attr('stroke', color)
			.attr('stroke-width', '.3');
	const limb = (d: string) =>
		h.path
			.attr('d', d)
			.attr('fill', 'none')
			.attr('stroke', '#d9a27e')
			.attr('stroke-width', '.12')
			.attr('stroke-linecap', 'round')
			.attr('stroke-linejoin', 'round');
	return h.svg.id('genius').attr('viewBox', '-1.2 -1.2 2.4 2.4').children(
		ring('#ffd23f'),
		ring('#fff7dc').attr('stroke-dasharray', '.44 .44'),
		h.circle
			.attr('r', '.63')
			.attr('fill', 'none')
			.attr('stroke', '#fff')
			.attr('stroke-opacity', '.45')
			.attr('stroke-width', '.05'),
		limb('M.18-.1L.6-.16L.95-.12'),
		limb('M.18.1L.6.17L.93.2'),
		h.rect
			.attr('x', '-.42')
			.attr('y', '-.21')
			.attr('width', '.5')
			.attr('height', '.42')
			.attr('rx', '.14')
			.attr('fill', '#d9a27e'),
		h.rect
			.attr('x', '0')
			.attr('y', '-.19')
			.attr('width', '.3')
			.attr('height', '.38')
			.attr('rx', '.09')
			.attr('fill', '#e4572e'),
		limb('M-.33-.22L-.12-.36L.02-.16'),
		limb('M-.33.22L-.12.36L.02.16'),
		// The open book.
		h.path
			.attr('d', 'M-.12-.2H.12V.2H-.12Z')
			.attr('fill', '#fff')
			.attr('stroke', '#27506b')
			.attr('stroke-width', '.03'),
		h.path
			.attr(
				'd',
				'M-.12 0H.12M-.06-.15V-.05M0-.15V-.05M.06-.15V-.05M-.06.05V.15M0 .05V.15'
			)
			.attr('stroke', '#27506b')
			.attr('stroke-opacity', '.6')
			.attr('stroke-width', '.018'),
		h.circle.attr('cx', '-.56').attr('r', '.15').attr('fill', '#d9a27e'),
		// Einstein's hair.
		h.path
			.attr(
				'd',
				'M-.52-.17C-.6-.24-.68-.2-.7-.15C-.8-.13-.8-.04-.76 0C-.8.04-.8.13-.7.15C-.68.2-.6.24-.52.17C-.64.1-.64-.1-.52-.17Z'
			)
			.attr('fill', '#f4f4f2')
	);
}

/** Backstrokers count strokes from the flags, 5 m before each wall. */
function flags<Msg>(h: Html.H<Msg>, side: string) {
	const colors = ['#ff5a36', '#ffffff', '#ffd23f'];
	return h.svg
		.attr('viewBox', '0 0 .4 7.5')
		.class(`pool-flags ${side}`)
		.children(
			h.path
				.attr('d', 'M.05 0V7.5')
				.attr('stroke', '#fff')
				.attr('stroke-width', '.03'),
			...Array.from({ length: 15 }, (_, index) =>
				h.path
					.attr(
						'd',
						`M.05 ${index / 2 + 0.08}V${index / 2 + 0.42}L.34 ${index / 2 + 0.25}Z`
					)
					.attr('fill', colors[index % colors.length])
			)
		);
}

export function poolView<Msg>(h: Html.H<Msg>) {
	return h.figure.children(
		h.div
			.id('pool')
			.class('pool')
			.attr('role', 'img')
			.attr(
				'aria-label',
				'A pool from above. One man swims backstroke laps while another lies in an inner tube, reading.'
			)
			.children(
				h.canvas.class('absolute inset-0 size-full'),
				h.div.class('pool-rope top-1/3'),
				h.div.class('pool-rope top-2/3'),
				genius(h),
				swimmer(h),
				flags(h, 'left-[calc(var(--m)*5)]'),
				flags(h, 'right-[calc(var(--m)*5)] -scale-x-100')
			),
		h.figcaption
			.class(
				'mx-auto flex w-full max-w-[46rem] items-baseline justify-between gap-6 px-6 pt-4 text-sm text-ink-soft'
			)
			.children(
				h.q.class('quotes-none').children(quote),
				h.button
					.id('pool-toggle')
					.attr('type', 'button')
					.attr('hidden', '')
					.attr('aria-label', 'Pause animation')
					.class(
						'-my-2 shrink-0 py-2 font-geist-mono text-xs hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink'
					)
					.children('Pause')
			)
	);
}
