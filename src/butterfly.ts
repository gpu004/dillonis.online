/*
 * One wing photo, mirrored and drawn four ways. Growing rectangles swap one
 * way for the next. The page draws the tracking marks on a second canvas.
 */

const blocks = 0;
const specimen = 1;
const trace = 2;
const raster = 3;

const loop = 16;
/** When each layer starts to cover the one before it. The loop ends as it began. */
const stages = [
	{ layer: specimen, at: 1 },
	{ layer: trace, at: 5.2 },
	{ layer: raster, at: 10.4 },
	{ layer: blocks, at: 13.4 }
];
const coverSeconds = 2.3;
const trackFrom = 6.4;
/** The whole specimen is in view, for visitors who prefer no motion. */
const stillTime = 4.6;

/** The photo is the left wing, with the middle of the body on its right edge. */
const wing = { width: 640, height: 987, body: 40 };
/** How strongly a raised wing tip grows towards the viewer. */
const near = 0.0004;
/** Page pixels in one cell of the layer map. */
const cell = 4;

type Box = [x: number, y: number, width: number, height: number];
type Point = [x: number, y: number];

const vertexSource = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0, 1); }
`;

/** Lengths are in page pixels until \`lift\` turns them into photo pixels. */
const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D photo, map;
uniform vec2 page, middle;
uniform float ratio, scale, fold, time, hush;
out vec4 ink;

const vec3 field = vec3(0.10, 0.36, 0.87);
const vec3 paper = vec3(0.97, 0.98, 1.0);
const vec3 ice = vec3(0.77, 0.86, 1.0);
const vec3 cobalt = vec3(0.07, 0.24, 0.83);
const vec3 navy = vec3(0.03, 0.09, 0.34);
const vec3 warm = vec3(1.0, 0.62, 0.38);
const float body = ${wing.body}.0;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
/* Where on the flat butterfly a point on the page is, wings raised by \`fold\`. */
vec2 lift(vec2 css) {
	vec2 q = (css - middle) / scale;
	float away = abs(q.x) - body;
	if (away < 0.0) return q;
	float rise = sin(fold) * ${near};
	float r = away / (cos(fold) + away * rise);
	return vec2(sign(q.x) * (body + r), q.y * (1.0 - r * rise));
}
vec4 look(vec2 p, float blur) {
	vec2 uv = vec2(1.0 - abs(p.x) / ${wing.width}.0, p.y / ${wing.height}.0 + 0.5);
	if (uv.x < 0.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0);
	return textureLod(photo, uv, max(0.0, log2(blur)));
}
float light(vec4 c) { return dot(c.rgb, vec3(0.3, 0.59, 0.11)); }
vec4 pixel(vec2 css, float size) {
	return look(lift((floor(css / size) + 0.5) * size), size / scale);
}

vec3 drawBlocks(vec2 css) {
	vec4 c = pixel(css, page.x < 640.0 ? 6.0 : 10.0);
	return c.a > 0.45 && light(c) < 0.74 ? paper : field;
}
vec3 drawSpecimen(vec2 css) {
	vec2 p = lift(css);
	vec4 c = look(p, 1.0 / (ratio * scale));
	if (c.a < 0.5) return paper;
	float v = light(c);
	if (c.r - c.b > 0.34 && c.g < 0.62 && v > 0.2) return warm;
	if (v < 0.13) return navy;
	if (v < 0.4) return cobalt;
	if (abs(p.x) < 58.0 && p.y > -190.0 && p.y < 215.0) return warm;
	return c.b > c.r + 0.03 || v < 0.58 ? ice : paper;
}
vec3 drawRaster(vec2 css) {
	float size = page.x < 640.0 ? 3.0 : 5.0;
	vec4 c = pixel(css, size);
	if (c.a > 0.45) return light(c) < 0.5 ? cobalt : ice;
	vec2 dot_ = mod(floor(css / size), 9.0);
	return dot_ == vec2(4) ? cobalt : ice;
}
/* Specks gather where the photo changes, so they trace the veins and edges. */
vec3 drawTrace(vec2 css) {
	vec2 p = lift(css);
	p += 3.0 * sin(p.yx * 0.02 + time * vec2(2, -2));
	const vec2 e = vec2(3, 0);
	vec4 left = look(p - e, 3.0), right = look(p + e, 3.0);
	vec4 up = look(p - e.yx, 3.0), down = look(p + e.yx, 3.0);
	float change = length(vec2(light(right) * right.a - light(left) * left.a, light(down) * down.a - light(up) * up.a));
	change += length(vec2(right.a - left.a, down.a - up.a));
	float speck = step(hash(floor(p / max(1.7, 1.0 / scale))) + 0.001, smoothstep(0.06, 0.7, change));
	return mix(field, mix(paper, vec3(0.42, 0.62, 1.0), hush), speck);
}

void main() {
	vec2 css = vec2(gl_FragCoord.x, page.y * ratio - gl_FragCoord.y) / ratio;
	int layer = int(texelFetch(map, ivec2(css / ${cell}.0), 0).r * 255.0 + 0.5);
	vec3 colour = layer == ${blocks} ? drawBlocks(css)
		: layer == ${specimen} ? drawSpecimen(css)
		: layer == ${trace} ? drawTrace(css)
		: drawRaster(css);
	ink = vec4(colour, 1);
}
`;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => {
	const t = clamp(value);
	return t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2;
};
/** The same number between 0 and 1 for the same seeds. */
const random = (a: number, b: number) => {
	const n = Math.sin(a * 91.7 + b * 263.3) * 43_758.5453;
	return n - Math.floor(n);
};

/** Cuts a box into uneven smaller ones, on whole cells. */
function divide(box: Box, largest: number, seed: number): Array<Box> {
	const [x, y, width, height] = box;
	if (
		width * height < largest * (0.4 + random(seed, 1) * 1.4) ||
		Math.max(width, height) < 8
	) {
		return [box];
	}
	const across = width > height * (0.7 + random(seed, 2) * 0.7);
	const length = across ? width : height;
	const cut = Math.round(length * (0.3 + random(seed, 3) * 0.4));
	const parts: [Box, Box] = across
		? [
				[x, y, cut, height],
				[x + cut, y, width - cut, height]
			]
		: [
				[x, y, width, cut],
				[x, y + cut, width, height - cut]
			];
	return [
		...divide(parts[0], largest, seed * 2),
		...divide(parts[1], largest, seed * 2 + 1)
	];
}

/** Returns a function that says which layer covers each cell at a given time. */
function layerMap(columns: number, rows: number) {
	const map = new Uint8Array(columns * rows);
	const tiles = stages.map((_, index) =>
		divide([0, 0, columns, rows], (columns * rows) / 22, 7 + index * 4)
	);
	const fill = (layer: number, x: number, y: number, w: number, h: number) => {
		const from = Math.max(0, Math.round(x));
		const to = Math.min(columns, Math.round(x + w));
		const bottom = Math.min(rows, Math.round(y + h));
		for (let row = Math.max(0, Math.round(y)); row < bottom; row++) {
			map.fill(layer, row * columns + from, row * columns + Math.max(from, to));
		}
	};
	return (time: number) => {
		map.fill(blocks);
		for (const [stage, { layer, at }] of stages.entries()) {
			if (time < at) {
				break;
			}
			const progress = (time - at) / coverSeconds;
			for (const [index, [x, y, width, height]] of tiles[stage].entries()) {
				const seed = index + 1 + stage * 50;
				const grown = (progress - random(seed, 4) * 0.55) / 0.45;
				if (grown <= 0) {
					continue;
				}
				// One side leads the other, so tiles open as bars before they fill.
				const lead = random(seed, 5) * 0.4;
				const w = width * ease(grown * 1.4 - lead);
				const h = height * ease(grown * 1.4 - (0.4 - lead));
				fill(
					layer,
					x + (width - w) * random(seed, 6),
					y + (height - h) * random(seed, 7),
					Math.max(w, 2),
					Math.max(h, 2)
				);
			}
			// Loose squares show another layer for a moment.
			for (let index = 0; index < 14; index++) {
				const seed = index + 1 + stage * 50;
				const age = time - at - random(seed, 8) * 1.2;
				if (age < 0 || age > 0.4 + random(seed, 9) * 0.9) {
					continue;
				}
				const size = 2 + Math.floor(random(seed, 10) ** 2 * 9);
				fill(
					(layer + 1 + Math.floor(random(seed, 11) * 3)) % 4,
					columns * (0.5 + (random(seed, 12) - 0.5) * 0.8),
					rows * random(seed, 13),
					size,
					size
				);
			}
		}
		return map;
	};
}

/** Finds busy parts of the wing, which the tracking marks move between. */
function findSpots(photo: HTMLImageElement): Array<Point> {
	const step = 40;
	const small = document.createElement('canvas');
	small.width = wing.width / 4;
	small.height = Math.round(wing.height / 4);
	const context = small.getContext('2d', { willReadFrequently: true });
	if (!context) {
		return [];
	}
	context.drawImage(photo, 0, 0, small.width, small.height);
	const { data, width, height } = context.getImageData(
		0,
		0,
		small.width,
		small.height
	);
	const spots: Array<Point> = [];
	const size = step / 4;
	for (let y = 0; y + size <= height; y += size) {
		for (let x = 0; x + size <= width; x += size) {
			let low = 255;
			let high = 0;
			let solid = true;
			for (let i = 0; i < size * size; i++) {
				const at = ((y + Math.floor(i / size)) * width + x + (i % size)) * 4;
				solid &&= data[at + 3] > 200;
				low = Math.min(low, data[at + 1]);
				high = Math.max(high, data[at + 1]);
			}
			if (solid && high - low > 150) {
				const fromBody = wing.width - (x * 4 + step / 2);
				const down = y * 4 + step / 2 - wing.height / 2;
				spots.push([-fromBody, down], [fromBody, down]);
			}
		}
	}
	return spots;
}

function createProgram(gl: WebGL2RenderingContext) {
	const program = gl.createProgram();
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vertexSource],
		[gl.FRAGMENT_SHADER, fragmentSource]
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) {
			return null;
		}
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Returns a function that paints one frame, or null without WebGL 2. */
function paintButterfly(
	canvas: HTMLCanvasElement,
	marks: HTMLCanvasElement,
	photo: HTMLImageElement
) {
	const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
	const pen = marks.getContext('2d');
	const program = gl && createProgram(gl);
	if (!gl || !pen || !program) {
		return null;
	}
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	// One triangle that covers the canvas.
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW
	);
	const corner = gl.getAttribLocation(program, 'corner');
	gl.enableVertexAttribArray(corner);
	gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

	const addTexture = (unit: number, smallFilter: number, filter: number) => {
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smallFilter);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
	};
	addTexture(0, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
	gl.generateMipmap(gl.TEXTURE_2D);
	addTexture(1, gl.NEAREST, gl.NEAREST);
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

	const uniform = (name: string) => gl.getUniformLocation(program, name);
	const at = {
		page: uniform('page'),
		middle: uniform('middle'),
		ratio: uniform('ratio'),
		scale: uniform('scale'),
		fold: uniform('fold'),
		time: uniform('time'),
		hush: uniform('hush')
	};
	gl.uniform1i(uniform('photo'), 0);
	gl.uniform1i(uniform('map'), 1);

	const spots = findSpots(photo);
	const font = `500 11px ${getComputedStyle(marks).fontFamily}`;
	let shape = '';
	let columns = 0;
	let rows = 0;
	let layersAt = layerMap(1, 1);

	return (time: number) => {
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		const ratio = Math.min(window.devicePixelRatio, 2);
		if (width === 0 || height === 0) {
			return;
		}
		if (shape !== `${width} ${height} ${ratio}`) {
			shape = `${width} ${height} ${ratio}`;
			for (const each of [canvas, marks]) {
				each.width = Math.round(width * ratio);
				each.height = Math.round(height * ratio);
			}
			gl.viewport(0, 0, canvas.width, canvas.height);
			columns = Math.ceil(width / cell);
			rows = Math.ceil(height / cell);
			layersAt = layerMap(columns, rows);
		}

		const turn = (time / loop) * Math.PI * 2;
		const scale = Math.min(
			(height * 0.84) / wing.height,
			(width * 0.94) / (wing.width * 2)
		);
		const fold = 0.38 - 0.28 * Math.cos(turn * 4);
		const middle: Point = [width / 2, height / 2 + Math.sin(turn * 2) * 5];
		const map = layersAt(time);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.R8,
			columns,
			rows,
			0,
			gl.RED,
			gl.UNSIGNED_BYTE,
			map
		);
		gl.uniform2f(at.page, width, height);
		gl.uniform2f(at.middle, ...middle);
		gl.uniform1f(at.ratio, ratio);
		gl.uniform1f(at.scale, scale);
		gl.uniform1f(at.fold, fold);
		gl.uniform1f(at.time, turn);
		gl.uniform1f(at.hush, clamp(time - trackFrom));
		gl.drawArrays(gl.TRIANGLES, 0, 3);

		pen.setTransform(ratio, 0, 0, ratio, 0, 0);
		pen.clearRect(0, 0, width, height);
		if (time < trackFrom) {
			return;
		}
		/** The inverse of `lift` in the shader. */
		const lay = ([x, y]: Point): Point => {
			const r = Math.max(0, Math.abs(x) - wing.body);
			const grow = 1 / (1 - r * Math.sin(fold) * near);
			const across =
				Math.min(Math.abs(x), wing.body) + r * Math.cos(fold) * grow;
			return [
				middle[0] + Math.sign(x) * across * scale,
				middle[1] + y * grow * scale
			];
		};
		const inTrace = ([x, y]: Point) =>
			map[Math.floor(y / cell) * columns + Math.floor(x / cell)] === trace;
		// Marks jump a few times a second, as a detector's would.
		const beat = Math.floor(time * 5) / 5;
		const found = spots
			.map((spot, index) => ({
				seed: index + 1,
				spot,
				score: Math.sin(
					beat * (0.7 + random(index, 20)) + random(index, 21) * 6.28
				)
			}))
			.sort((a, b) => b.score - a.score)
			.slice(
				0,
				Math.min(width < 640 ? 9 : 16, Math.ceil((beat - trackFrom + 0.2) * 8))
			)
			.map(({ seed, spot }) => ({ seed, at: lay(spot) }))
			.filter((mark) => inTrace(mark.at))
			.sort((a, b) => a.at[1] - b.at[1]);

		pen.lineWidth = 1;
		pen.font = font;
		pen.fillStyle = '#fff';
		for (const [index, { seed, at: from }] of found.entries()) {
			const [x, y] = from.map(Math.round);
			const next = found[index + 1]?.at;
			pen.strokeStyle = '#fff';
			if (next) {
				const bend = (random(seed, 22) - 0.5) * 0.7;
				const across = next[0] - x;
				const down = next[1] - y;
				pen.setLineDash([5, 5]);
				pen.beginPath();
				pen.moveTo(x, y);
				pen.quadraticCurveTo(
					x + across / 2 - down * bend,
					y + down / 2 + across * bend,
					...next
				);
				pen.stroke();
				pen.setLineDash([]);
			}
			const half = Math.round(
				(8 + random(seed, 23) * 16) * (width < 640 ? 0.7 : 1)
			);
			const arm = half * 0.6;
			pen.beginPath();
			for (const sx of [-1, 1]) {
				for (const sy of [-1, 1]) {
					pen.moveTo(x + sx * half, y + sy * (half - arm));
					pen.lineTo(x + sx * half, y + sy * half);
					pen.lineTo(x + sx * (half - arm), y + sy * half);
				}
			}
			pen.stroke();
			pen.strokeStyle = '#ffa468';
			pen.beginPath();
			pen.moveTo(x - 4, y - 4);
			pen.lineTo(x + 4, y + 4);
			pen.moveTo(x + 4, y - 4);
			pen.lineTo(x - 4, y + 4);
			pen.stroke();
			const label = `x:${x} y:${y}`;
			pen.fillText(
				label,
				Math.min(x - half, width - pen.measureText(label).width - 4),
				y - half - 5
			);
		}
	};
}

export async function startButterfly() {
	const stage = document.querySelector<HTMLElement>('#butterfly');
	const [canvas, marks] = stage?.querySelectorAll('canvas') ?? [];
	const toggle = document.querySelector<HTMLButtonElement>('#butterfly-toggle');
	if (!stage || !canvas || !marks || !toggle) {
		return;
	}
	const photo = new Image();
	photo.src = '/designs/swallowtail.webp';
	try {
		await Promise.all([
			photo.decode(),
			document.fonts.load(`500 11px ${getComputedStyle(marks).fontFamily}`)
		]);
	} catch {
		// Leave the plain blue background in view.
		return;
	}
	const paint = paintButterfly(canvas, marks, photo);
	if (!paint) {
		return;
	}

	let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	let time = playing ? 0 : stillTime;
	let last: number | null = null;
	let frame = 0;
	let visible = true;

	const tick = (now: number) => {
		// A long gap means the tab was hidden. It carries on from there.
		time += last === null ? 0 : Math.min(0.1, (now - last) / 1000);
		time %= loop;
		last = now;
		paint(time);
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
	}).observe(stage);
	new ResizeObserver(() => {
		paint(time);
	}).observe(stage);

	toggle.hidden = false;
	update();
}
