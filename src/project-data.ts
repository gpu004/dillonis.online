type Project = {
	name: string;
	description: string;
	language: string;
	stars?: string;
	links: {
		label: string;
		url: string;
	}[];
};

export const projects: Project[] = [
	{
		name: 'openchaos',
		description:
			'Open-source deterministic simulation and property-based testing — exhaustively explore your system in simulation, inject faults, and get a perfect repro of every failure',
		language: 'Open Source',
		links: [{ label: 'GitHub', url: 'https://github.com/gpu004/openchaos' }]
	},
	{
		name: 'rope-man',
		description:
			"Terminal reimplementation of Armin Ronacher's rope-man game, built with OpenTUI",
		language: 'TypeScript · Effect',
		links: [{ label: 'GitHub', url: 'https://github.com/gpu004/rope-man' }]
	},
	{
		name: 'turbo',
		description:
			'Distributed job queue backed by Cloudflare R2, with Durable Object brokers and a TLA+ model of the commit protocol',
		language: 'TypeScript · Effect',
		links: [{ label: 'GitHub', url: 'https://github.com/gpu004/turbo' }]
	},
	{
		name: 'napkin-math-gpu',
		description:
			'GPU benchmarks and a Rust CLI for estimating kernel, memory, and interconnect performance from first principles',
		language: 'Rust',
		links: [
			{ label: 'GitHub', url: 'https://github.com/gpu004/napkin-math-gpu' }
		]
	},
	{
		name: 'benchpress',
		description:
			'Cloud sandbox benchmarks that compare startup and warm-command latency across providers and verify each result',
		language: 'Python',
		links: [{ label: 'GitHub', url: 'https://github.com/gpu004/benchpress' }]
	},
	{
		name: 'untrap-for-instagram',
		description:
			'Chromium extension that hides the Instagram home feed while keeping messages, stories, and shared posts accessible',
		language: 'JavaScript',
		links: [
			{ label: 'GitHub', url: 'https://github.com/gpu004/untrap-for-instagram' }
		]
	},
	{
		name: '1millionspheres',
		description: 'PBR Three.js demo with 1,000,000 unique spheres',
		language: 'TypeScript',
		links: [
			{
				label: 'GitHub',
				url: 'https://github.com/gpu004/1millionspheres'
			},
			{
				label: 'Demo',
				url: 'https://three-ezinstancedmesh2-dynamic-bvh-cmdalhx5.stackblitz.io'
			}
		]
	},
	{
		name: 'dusty',
		description: 'Market maker simulation with spread and PnL modeling',
		language: 'Rust',
		links: [
			{
				label: 'GitHub',
				url: 'https://github.com/gpu004/dusty'
			}
		]
	},
	{
		name: 'automatic-disco',
		description: 'Tree-walking interpreter in Go',
		language: 'Go',
		links: [
			{
				label: 'GitHub',
				url: 'https://github.com/gpu004/automatic-disco'
			}
		]
	},
	{
		name: 'blazingly-fast-javascript',
		description:
			'Performance experiments on a TypeScript game server, with a Rust load generator and a Go dashboard for the results',
		language: 'TypeScript · Rust · Go',
		links: [
			{
				label: 'GitHub',
				url: 'https://github.com/gpu004/blazingly-fast-javascript'
			}
		]
	},
	{
		name: 'NotifyHub',
		description:
			'Asynchronous email, SMS, and push notification service with FastAPI, Celery, Redis, and a React dashboard',
		language: 'Python · React',
		links: [{ label: 'GitHub', url: 'https://github.com/gpu004/ready-redis' }]
	},
	{
		name: 'cocossd-image-detection',
		description:
			'Browser demos for object and face detection using pretrained TensorFlow.js models',
		language: 'JavaScript · TensorFlow.js',
		links: [
			{
				label: 'GitHub',
				url: 'https://github.com/gpu004/cocossd-image-detection'
			}
		]
	},
	{
		name: 'advance-database',
		description:
			'Advanced Database Systems course notes and Docker examples for AQuery, KDB-X, and ReproZip',
		language: 'Docker · Python',
		links: [
			{ label: 'GitHub', url: 'https://github.com/gpu004/advance-database' }
		]
	},
	{
		name: 'config',
		description:
			'Neovim configuration with language-server tooling, Telescope search, Harpoon marks, and Git integrations',
		language: 'Lua · Neovim',
		links: [{ label: 'GitHub', url: 'https://github.com/gpu004/config' }]
	},
	{
		name: '6666',
		description:
			"Experimental OCaml rewrite of TigerBeetle's ledger state machine",
		language: 'OCaml',
		links: [{ label: 'GitHub', url: 'https://github.com/gpu004/6666' }]
	}
];
