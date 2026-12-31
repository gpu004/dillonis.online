import { paintWater } from './water';

/** The pool is three 2.5 m lanes, and he swims in the middle one. */
const poolHeight = 7.5;
const laneY = 3.75;
/** From his middle to the wall, with his feet or his hands on it. */
const reach = 1.4;

const speed = 1.25;
const glide = 1.2;
const turnSeconds = 0.9;
const strokesPerSecond = 0.7;

const smooth = (from: number, to: number, value: number) => {
	const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
};

/** Where he is after `time` seconds of laps in a pool `length` metres long. */
function swim(time: number, length: number) {
	const distance = Math.max(1, length - 2 * reach);
	const swimSeconds = Math.max(0.5, (distance - glide) / speed);
	const lapSeconds = swimSeconds + turnSeconds;
	const lap = Math.floor(time / lapSeconds);
	const t = time - lap * lapSeconds;
	const swum = Math.min(distance, speed * t + glide * (1 - Math.exp(-t / 0.5)));
	const turning = smooth(swimSeconds, lapSeconds, t);
	const back = lap % 2 === 1;
	return {
		x: back ? length - reach - swum : reach + swum,
		angle: Math.PI * ((lap % 2) + turning),
		/** 0 while he glides or turns, 1 while he strokes. */
		effort: smooth(0.6, 1.6, t) * (1 - smooth(0, 0.4, turning)),
		phase: t * strokesPerSecond * 2 * Math.PI
	};
}

/** Pulls through the water beside him, then recovers straight over the top. */
function armPoints(side: number, phase: number, effort: number) {
	const reachX = Math.cos(phase);
	const pull = Math.max(0, Math.sin(phase));
	const x = 1 + (reachX - 1) * effort;
	const y = -0.14 * (1 - effort) + (0.03 + 0.42 * pull) * effort;
	const hand = [0.42 + 0.62 * x, side * (0.2 + y)];
	const elbow = [
		0.42 + 0.33 * x - 0.06 * pull * effort,
		side * (0.22 + y * 0.6 + 0.1 * pull * effort)
	];
	return `.42,${side * 0.2} ${elbow.join()} ${hand.join()}`;
}

export function startPool() {
	const pool = document.querySelector<HTMLElement>('#pool');
	const canvas = pool?.querySelector('canvas');
	const swimmer = pool?.querySelector<SVGElement>('#swimmer');
	const genius = pool?.querySelector<SVGElement>('#genius');
	const toggle = document.querySelector<HTMLButtonElement>('#pool-toggle');
	if (!pool || !canvas || !swimmer || !genius || !toggle) {
		return;
	}
	const arms = swimmer.querySelectorAll('[data-arm]');
	const legs = swimmer.querySelectorAll('[data-leg]');
	const water = paintWater(canvas);
	const night = window.matchMedia('(prefers-color-scheme: dark)');

	// He is already under way when the page opens.
	let time = 5.2;
	let last: number | null = null;
	let frame = 0;
	let visible = true;
	let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const draw = () => {
		const metre = pool.clientHeight / poolHeight;
		const length = pool.clientWidth / metre;
		const { x, angle, effort, phase } = swim(time, length);
		swimmer.style.transform = `translate(${x * metre}px, ${laneY * metre}px) translate(-50%, -50%) rotate(${angle}rad)`;
		for (const [index, arm] of arms.entries()) {
			const side = index === 0 ? -1 : 1;
			arm.setAttribute(
				'points',
				armPoints(side, phase + index * Math.PI, effort)
			);
		}
		for (const [index, leg] of legs.entries()) {
			const side = index === 0 ? -1 : 1;
			const kick = Math.sin(time * 14 + index * Math.PI) * 0.045;
			leg.setAttribute(
				'points',
				`-.2,${side * 0.08} ${-0.55 + kick},${side * 0.1} ${-0.92 + kick * 2},${side * 0.07}`
			);
		}
		const restX = length * 0.74 + Math.sin(time * 0.21) * 0.18;
		const restY = 6.24 + Math.sin(time * 0.34) * 0.06;
		genius.style.transform = `translate(${restX * metre}px, ${restY * metre}px) translate(-50%, -50%) rotate(${-0.35 + Math.sin(time * 0.27) * 0.12}rad)`;
		water?.({
			metre,
			time,
			night: night.matches,
			swimmer: [x, laneY, Math.cos(angle), Math.sin(angle)],
			effort,
			genius: [restX, restY]
		});
	};

	const tick = (now: number) => {
		// A long gap means the tab was hidden. He waits for the visitor.
		time += last === null ? 0 : Math.min(0.1, (now - last) / 1000);
		last = now;
		draw();
		frame = requestAnimationFrame(tick);
	};

	const update = () => {
		cancelAnimationFrame(frame);
		last = null;
		toggle.textContent = playing ? 'Pause' : 'Play';
		toggle.setAttribute(
			'aria-label',
			playing ? 'Pause animation' : 'Play animation'
		);
		if (playing && visible) {
			frame = requestAnimationFrame(tick);
		}
	};

	toggle.addEventListener('click', () => {
		playing = !playing;
		update();
	});
	new IntersectionObserver((entries) => {
		visible = entries.at(-1)?.isIntersecting ?? visible;
		update();
	}).observe(pool);
	new ResizeObserver(draw).observe(pool);
	night.addEventListener('change', draw);

	toggle.hidden = false;
	update();
}
