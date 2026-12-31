type Scene = {
	/** Pixels in a metre, before the device pixel ratio. */
	metre: number;
	time: number;
	night: boolean;
	/** Position, then the direction he faces. */
	swimmer: [number, number, number, number];
	effort: number;
	genius: [number, number];
};

const vertexSource = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

/** Everything is in metres, with y pointing down as it does on the page. */
const fragmentSource = `
precision highp float;
uniform vec2 size;
uniform float metre, time, night, effort;
uniform vec4 swimmer;
uniform vec2 genius;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/* Light focused by the surface, after "Tileable Water Caustic" by Dave Hoskins. */
float caustic(vec2 at) {
	vec2 p = mod(at, 6.28318530718) - 250.0;
	vec2 i = p;
	float c = 1.0;
	for (int n = 0; n < 5; n++) {
		float t = time * 0.55 * (1.0 - 3.5 / float(n + 1));
		i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
		c += 1.0 / length(vec2(p.x / (sin(i.x + t) / 0.005), p.y / (cos(i.y + t) / 0.005)));
	}
	c = 1.17 - pow(c / 5.0, 1.4);
	return clamp(pow(abs(c), 8.0), 0.0, 1.0);
}
float box(vec2 p, vec2 half_) {
	vec2 d = abs(p) - half_;
	float edge = 1.0 / metre;
	return (1.0 - smoothstep(-edge, edge, d.x)) * (1.0 - smoothstep(-edge, edge, d.y));
}

void main() {
	vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / metre;
	float len = size.x / metre;

	/* Along his body, with +x ahead of him. Both men are drawn larger than life. */
	vec2 away = (p - swimmer.xy) / 1.3;
	vec2 body = vec2(dot(away, swimmer.zw), dot(away, vec2(-swimmer.w, swimmer.z)));
	float behind = -body.x - 0.5;
	float trail = smoothstep(-0.4, 0.6, behind) * exp(-max(behind, 0.0) * 0.4);
	float width = 0.2 + max(behind, 0.0) * 0.2;
	float side = abs(body.y) / width - 1.0;
	float wake = trail * exp(-side * side * 3.0) * effort;
	float ring = length(p - genius) / 1.2;
	float bob = sin(ring * 9.0 - time * 2.2) * exp(-max(ring - 0.7, 0.0) * 1.7) * smoothstep(0.5, 0.8, ring);

	vec2 bend = 0.05 * vec2(
		sin(p.y * 2.3 + time * 0.9) + sin(p.y * 5.1 - time * 1.3 + p.x) * 0.5,
		sin(p.x * 1.9 + time * 0.8) + sin(p.x * 4.3 + time * 1.1 + p.y) * 0.6);
	bend += wake * 0.12 * vec2(sin(behind * 9.0 - time * 5.0), cos(behind * 7.0 - time * 6.0));
	bend += bob * 0.025;
	vec2 q = p + bend;

	/* The floor: tiles, then a dark line with a T under each lane. */
	float depth = 0.5 + 0.5 * sin(q.x * 0.35 + 1.0) * cos(q.y * 0.4);
	vec3 water = mix(
		mix(vec3(0.33, 0.77, 0.87), vec3(0.23, 0.69, 0.83), depth),
		mix(vec3(0.03, 0.27, 0.40), vec3(0.015, 0.17, 0.29), depth), night);
	vec2 tile = abs(fract(q * 2.0) - 0.5);
	water *= 1.0 - 0.06 * smoothstep(0.455, 0.49, max(tile.x, tile.y));
	float lane = mod(q.y, 2.5) - 1.25;
	float line = max(
		box(vec2(q.x - len * 0.5, lane), vec2(len * 0.5 - 2.0, 0.12)),
		max(box(vec2(q.x - 2.0, lane), vec2(0.12, 0.5)),
			box(vec2(q.x - len + 2.0, lane), vec2(0.12, 0.5))));
	water = mix(water, mix(vec3(0.05, 0.27, 0.42), vec3(0.0, 0.06, 0.12), night), line * 0.82);

	/* Shadows on the floor. */
	vec2 cast_ = vec2(0.25, 0.4);
	vec2 s = (q - swimmer.xy - cast_) / 1.3;
	s = vec2(dot(s, swimmer.zw), dot(s, vec2(-swimmer.w, swimmer.z)));
	float shade = 1.0 - smoothstep(0.5, 1.3, length(s * vec2(1.0, 3.2)));
	shade = max(shade, 1.0 - smoothstep(0.1, 0.3, abs(length(q - genius - cast_) / 1.2 - 0.55)));
	float rope = min(abs(q.y - 2.5 - cast_.y), abs(q.y - 5.0 - cast_.y));
	shade = max(shade, 0.7 * (1.0 - smoothstep(0.03, 0.14, rope)));
	water *= 1.0 - 0.28 * shade;

	/* Two turned layers, so the pattern does not visibly repeat. */
	float light = caustic(q * 1.5) * 0.6 + caustic(mat2(0.8, 0.6, -0.6, 0.8) * q * 1.05 + 2.0) * 0.6;
	light *= 1.0 - 0.6 * shade;
	water += light * mix(vec3(0.42, 0.36, 0.28), vec3(0.08, 0.30, 0.34), night);

	/* Foam where he kicks, breaking up as it drifts behind him. */
	vec2 drift = p * 9.0 + vec2(0.0, time * 0.6);
	float bubbles = noise(drift) * 0.6 + noise(drift * 2.3) * 0.4;
	float kick = exp(-pow(length((body + vec2(1.05, 0.0)) * vec2(1.5, 2.6)), 2.0) * 2.0);
	float foam = (1.0 - smoothstep(0.35, 0.62, bubbles)) * kick * 1.3 + smoothstep(0.45, 0.8, bubbles) * wake * 0.75;
	water = mix(water, mix(vec3(1.0), vec3(0.62, 0.86, 0.92), night), clamp(foam * effort, 0.0, 0.9));
	water += bob * 0.035;

	gl_FragColor = vec4(water, 1.0);
}
`;

/** Returns a function that paints one frame, or null without WebGL. */
export function paintWater(canvas: HTMLCanvasElement) {
	const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
	const program = gl?.createProgram();
	if (!gl || !program) {
		return null;
	}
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
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		// Leave the plain blue background in view.
		canvas.hidden = true;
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
	const uniform = (name: string) => gl.getUniformLocation(program, name);
	const at = {
		size: uniform('size'),
		metre: uniform('metre'),
		time: uniform('time'),
		night: uniform('night'),
		effort: uniform('effort'),
		swimmer: uniform('swimmer'),
		genius: uniform('genius')
	};

	return (scene: Scene) => {
		const ratio = Math.min(window.devicePixelRatio, 1.5);
		const width = Math.round(canvas.clientWidth * ratio);
		const height = Math.round(canvas.clientHeight * ratio);
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
			gl.viewport(0, 0, width, height);
		}
		gl.uniform2f(at.size, width, height);
		gl.uniform1f(at.metre, scene.metre * ratio);
		gl.uniform1f(at.time, scene.time);
		gl.uniform1f(at.night, scene.night ? 1 : 0);
		gl.uniform1f(at.effort, scene.effort);
		gl.uniform4f(at.swimmer, ...scene.swimmer);
		gl.uniform2f(at.genius, ...scene.genius);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};
}
