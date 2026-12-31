import { stops } from './story-data';

type Point = readonly [number, number];
type Camera = { x: number; y: number; span: number };

/** Mercator, in degrees of longitude, with y pointing down. */
const project = ([lon, lat]: Point): Point => [
	lon,
	-(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const places = stops.map(({ at }) => project(at));

/** A point on a globe of radius 1. */
const vector = ([lon, lat]: Point) => {
	const a = (lon * Math.PI) / 180;
	const b = (lat * Math.PI) / 180;
	return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
};

const legSteps = 64;

/** Long legs follow the great circle. Short ones get a gentle bow. */
const legs = stops.slice(1).map(({ at: to }, index) => {
	const from = stops[index].at;
	const [x1, y1] = project(from);
	const [x2, y2] = project(to);
	const size = Math.hypot(x2 - x1, y2 - y1);
	const start = vector(from);
	const end = vector(to);
	const angle = Math.acos(
		Math.min(
			1,
			start.reduce((sum, value, axis) => sum + value * end[axis], 0)
		)
	);
	const points = Array.from({ length: legSteps + 1 }, (_, step): Point => {
		const t = step / legSteps;
		if (size < 30) {
			const bow = 0.6 * t * (1 - t);
			return [
				mix(x1, x2, t) + (y2 - y1) * bow,
				mix(y1, y2, t) - (x2 - x1) * bow
			];
		}
		const [x, y, z] = start.map(
			(value, axis) =>
				(value * Math.sin((1 - t) * angle) + end[axis] * Math.sin(t * angle)) /
				Math.sin(angle)
		);
		return project([
			(Math.atan2(y, x) * 180) / Math.PI,
			(Math.asin(z) * 180) / Math.PI
		]);
	});
	return { points, size };
});

const lastStop = stops.length - 1;
const wholeRoute: Camera = { x: 3, y: -37, span: 204 };

/** Where the plane and the camera are, `progress` stops along the route. */
function scene(progress: number) {
	const leg = Math.min(lastStop - 1, Math.floor(progress));
	const t = ease(Math.min(1, progress - leg));
	const { points, size } = legs[leg];
	const step = Math.min(legSteps - 1, Math.floor(t * legSteps));
	const [ax, ay] = points[step];
	const [bx, by] = points[step + 1];
	const along = t * legSteps - step;
	const plane: Point = [mix(ax, bx, along), mix(ay, by, along)];
	const near = Math.exp(
		mix(Math.log(stops[leg].span), Math.log(stops[leg + 1].span), t)
	);
	const camera = {
		x: plane[0],
		y: plane[1],
		span: Math.max(near, size * 1.5 * Math.sin(Math.PI * t))
	};
	// Past the last stop, the camera pulls back to show the whole route.
	const out = ease(Math.min(1, Math.max(0, progress - lastStop)));
	return {
		leg,
		t,
		plane,
		heading: Math.atan2(by - ay, bx - ax),
		camera: {
			x: mix(camera.x, wholeRoute.x, out),
			y: mix(camera.y, wholeRoute.y, out),
			span: Math.exp(mix(Math.log(camera.span), Math.log(wholeRoute.span), out))
		}
	};
}

const day = {
	sea: '#4cbcd6',
	land: '#f4ecdb',
	grid: '#1f6fb21f',
	ink: '#171717',
	halo: '#f4ecdb'
};
const night = {
	sea: '#05364e',
	land: '#1b2126',
	grid: '#8fd3ea1c',
	ink: '#ededed',
	halo: '#1b2126'
};
const orange = '#ff5a36';

/** Nose towards +x, 24 pixels long. */
const planeShape =
	'M12 0C12-1.2 10-1.8 8-1.8L3.5-1.8L-2-10H-4.5L-1.8-1.8L-7-1.6L-9.5-4.5H-11L-9.6 0L-11 4.5H-9.5L-7 1.6L-1.8 1.8L-4.5 10H-2L3.5 1.8L8 1.8C10 1.8 12 1.2 12 0Z';

export async function startStoryMap() {
	const canvas = document.querySelector<HTMLCanvasElement>('#story-map canvas');
	const context = canvas?.getContext('2d');
	const markers = Array.from(document.querySelectorAll('[data-stop]'));
	if (!canvas || !context || markers.length === 0) {
		return;
	}
	const { default: map } = await import('./map.json');
	const land = new Path2D(map.land);
	const rivers = new Path2D(map.rivers);
	const plane = new Path2D(planeShape);
	const dark = window.matchMedia('(prefers-color-scheme: dark)');
	const still = window.matchMedia('(prefers-reduced-motion: reduce)');

	/** The stop being read, with the fraction of the way to the next one. */
	const readProgress = () => {
		const { bottom } = canvas.getBoundingClientRect();
		// Before any scrolling, no stop has been reached, however tall the window.
		const line =
			bottom + Math.min(window.scrollY, (window.innerHeight - bottom) * 0.4);
		const tops = markers.map((marker) => marker.getBoundingClientRect().top);
		const next = tops.findIndex((top) => top > line);
		if (next === 0) {
			return 0;
		}
		if (next === -1) {
			return markers.length - 1;
		}
		// Fly during the last stretch before the next stop, and wait until then.
		const gap = tops[next] - tops[next - 1];
		const flight = Math.min(gap, window.innerHeight * 0.45);
		return next - Math.min(1, (tops[next] - line) / flight);
	};

	/** The list brightens the stop that the plane is at. */
	const mark = (progress: number) => {
		const current = Math.round(progress);
		for (const [index, marker] of markers.entries()) {
			marker.toggleAttribute('data-current', index === current);
		}
	};

	const draw = (progress: number, turn: number | null) => {
		const ratio = Math.min(window.devicePixelRatio, 2);
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		const pixelWidth = Math.round(width * ratio);
		const pixelHeight = Math.round(height * ratio);
		if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
			canvas.width = pixelWidth;
			canvas.height = pixelHeight;
		}
		const colors = dark.matches ? night : day;
		const { leg, t, plane: at, heading, camera } = scene(progress);
		const scale = Math.min(width, height * 2) / camera.span;
		const toScreen = ([x, y]: Point): Point => [
			(x - camera.x) * scale + width / 2,
			(y - camera.y) * scale + height / 2
		];

		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		context.fillStyle = colors.sea;
		context.fillRect(0, 0, width, height);

		// The map is stored in hundredths of a degree.
		context.save();
		context.translate(width / 2, height / 2);
		context.scale(scale / 100, scale / 100);
		context.translate(-camera.x * 100, -camera.y * 100);
		context.fillStyle = colors.land;
		// oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- This fills a canvas path, not an array.
		context.fill(land);
		context.strokeStyle = colors.sea;
		context.lineWidth = (Math.min(2, scale / 40) * 100) / scale;
		context.lineJoin = 'round';
		// From far away, rivers are only specks.
		if (scale > 12) {
			context.stroke(rivers);
		}
		context.restore();

		// Tiles, as on the floor of the pool on the homepage.
		const tile = [0.25, 0.5, 1, 2, 5, 10, 20, 40].find((n) => n * scale > 56);
		if (tile) {
			context.strokeStyle = colors.grid;
			context.lineWidth = 1;
			context.beginPath();
			const [left, top] = toScreen([
				Math.floor((camera.x - width / 2 / scale) / tile) * tile,
				Math.floor((camera.y - height / 2 / scale) / tile) * tile
			]);
			for (let x = left; x < width; x += tile * scale) {
				context.moveTo(x, 0);
				context.lineTo(x, height);
			}
			for (let y = top; y < height; y += tile * scale) {
				context.moveTo(0, y);
				context.lineTo(width, y);
			}
			context.stroke();
		}

		context.strokeStyle = orange;
		context.lineWidth = 2;
		context.lineCap = 'round';
		context.setLineDash([1, 5]);
		context.beginPath();
		for (let index = 0; index <= leg; index++) {
			const { points } = legs[index];
			const flown =
				index < leg
					? points
					: [...points.slice(0, Math.floor(t * legSteps) + 1), at];
			for (const [step, point] of flown.entries()) {
				const [x, y] = toScreen(point);
				if (step === 0) {
					context.moveTo(x, y);
				} else {
					context.lineTo(x, y);
				}
			}
		}
		context.stroke();
		context.setLineDash([]);

		// The nearest stop is labelled first. Later labels give way to it.
		const reached = Math.min(lastStop, leg + (t > 0.5 ? 1 : 0));
		const taken: Array<[number, number, number, number]> = [];
		context.font = '500 13px "Geist Variable", sans-serif';
		context.textBaseline = 'middle';
		context.lineJoin = 'round';
		for (let index = reached; index >= 0; index--) {
			const [x, y] = toScreen(places[index]);
			context.beginPath();
			context.arc(x, y, index === reached ? 5 : 3.5, 0, 2 * Math.PI);
			context.fillStyle = orange;
			context.fill();
			context.lineWidth = 2;
			context.strokeStyle = colors.halo;
			context.stroke();
		}
		for (let index = reached; index >= 0; index--) {
			const [x, y] = toScreen(places[index]);
			const { city } = stops[index];
			const textWidth = context.measureText(city).width;
			// The plane is parked on the stop it has reached.
			const labelY = y + (index === reached ? 29 : 20);
			const label: [number, number, number, number] = [
				x - textWidth / 2,
				labelY - 9,
				x + textWidth / 2,
				labelY + 9
			];
			const covered = taken.some(
				([l, u, r, d]) =>
					label[0] < r + 6 && label[2] > l - 6 && label[1] < d && label[3] > u
			);
			if (covered) {
				continue;
			}
			taken.push(label);
			context.lineWidth = 4;
			context.strokeText(city, label[0], labelY);
			context.fillStyle = colors.ink;
			context.fillText(city, label[0], labelY);
		}

		const [x, y] = toScreen(at);
		context.save();
		context.translate(x, y);
		// It climbs away from each stop and comes back down at the next.
		const size = 1.25 + 0.6 * Math.sin(Math.PI * t);
		context.shadowColor = '#0005';
		context.shadowBlur = 4 * ratio;
		context.shadowOffsetX = 3 * size * ratio;
		context.shadowOffsetY = 6 * (size - 0.6) * ratio;
		context.rotate(turn ?? heading);
		context.scale(size, size);
		context.fillStyle = dark.matches ? '#ffffff' : '#171717';
		// oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- This fills a canvas path, not an array.
		context.fill(plane);
		context.restore();
	};

	let shown: number | null = null;
	let turn = 0;
	let frame = 0;

	const tick = () => {
		frame = 0;
		const target = readProgress();
		mark(target);
		if (still.matches) {
			draw(Math.round(target), null);
			return;
		}
		if (shown === null) {
			shown = target;
			turn = scene(target).heading;
		}
		shown += (target - shown) * 0.12;
		if (Math.abs(target - shown) < 0.0005) {
			shown = target;
		}
		// Turn the short way round.
		const off = scene(shown).heading - turn;
		const short = Math.atan2(Math.sin(off), Math.cos(off));
		turn += short * 0.15;
		draw(shown, turn);
		if (shown !== target || Math.abs(short) > 0.005) {
			schedule();
		}
	};
	const schedule = () => {
		frame ||= requestAnimationFrame(tick);
	};

	window.addEventListener('scroll', schedule, { passive: true });
	new ResizeObserver(schedule).observe(canvas);
	dark.addEventListener('change', schedule);
	await document.fonts.load('500 13px "Geist Variable"');
	schedule();
}
