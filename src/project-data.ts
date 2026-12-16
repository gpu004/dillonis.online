import { handle } from './menu-data.ts';

type Project = {
	name: string;
	description: string;
	language: string;
	stars?: string;
	links: Array<{
		label: string;
		url: string;
	}>;
};

export const projects: Array<Project> = [
	{
		name: 'openchaos',
		description:
			'Open-source deterministic simulation and property-based testing — exhaustively explore your system in simulation, inject faults, and get a perfect repro of every failure',
		language: 'Open Source',
		links: [{ label: 'GitHub', url: `https://github.com/${handle}/openchaos` }]
	},
	{
		name: 'rope-man',
		description:
			"Terminal reimplementation of Armin Ronacher's rope-man game, built with OpenTUI",
		language: 'TypeScript · Effect',
		links: [{ label: 'GitHub', url: `https://github.com/${handle}/rope-man` }]
	},
	{
		name: 'turbo',
		description:
			'Distributed job queue backed by Cloudflare R2, with Durable Object brokers and a TLA+ model of the commit protocol',
		language: 'TypeScript · Effect',
		links: [{ label: 'GitHub', url: `https://github.com/${handle}/turbo` }]
	},
	{
		name: 'napkin-math-gpu',
		description:
			'GPU benchmarks and a Rust CLI for estimating kernel, memory, and interconnect performance from first principles',
		language: 'Rust',
		links: [
			{ label: 'GitHub', url: `https://github.com/${handle}/napkin-math-gpu` }
		]
	},
	{
		name: 'benchpress',
		description:
			'Cloud sandbox benchmarks that compare startup and warm-command latency across providers and verify each result',
		language: 'Python',
		links: [{ label: 'GitHub', url: `https://github.com/${handle}/benchpress` }]
	},
	{
		name: 'untrap-for-instagram',
		description:
			'Chromium extension that hides the Instagram home feed while keeping messages, stories, and shared posts accessible',
		language: 'JavaScript',
		links: [
			{
				label: 'GitHub',
				url: `https://github.com/${handle}/untrap-for-instagram`
			}
		]
	},
	{
		name: '1millionspheres',
		description: 'PBR Three.js demo with 1,000,000 unique spheres',
		language: 'TypeScript',
		links: [
			{
				label: 'GitHub',
				url: `https://github.com/${handle}/1millionspheres`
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
				url: `https://github.com/${handle}/dusty`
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
				url: `https://github.com/${handle}/automatic-disco`
			}
		]
	},
	{
		name: '6666',
		description:
			"Experimental OCaml rewrite of TigerBeetle's ledger state machine",
		language: 'OCaml',
		links: [{ label: 'GitHub', url: `https://github.com/${handle}/6666` }]
	}
];
