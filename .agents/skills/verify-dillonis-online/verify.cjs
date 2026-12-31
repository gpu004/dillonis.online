#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createServer } = require('node:http');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { gunzipSync } = require('node:zlib');
const { chromium, devices } = require('playwright');
const { handle } = require('../../../src/menu-data.ts');

const journeys = {
	navigation: {
		about: 'Home, Links, Projects, browser Back and the 404 page',
		run: navigation
	},
	story: {
		about: 'The story, and the map that follows it',
		run: story
	},
	blog: {
		about: 'The post list and every post, on this site',
		run: blog
	},
	design: {
		about: 'The design gallery and every image in it',
		run: design
	},
	modes: {
		about: 'NORMAL, INSERT and VISUAL modes and the Links Keybinds dialog',
		run: modes
	},
	projects: {
		about: 'Project selection, repository and demo links, Projects keybinds',
		run: projects
	},
	'profile-links': {
		about: 'Outbound profile links by Tab, click and shortcut',
		run: profileLinks
	},
	appearance: {
		about: 'Light and dark layout at 1280px and 320px, with screenshots',
		run: appearance
	},
	analytics: {
		about: 'PostHog page views, opened links, and own-device opt-out',
		run: analytics
	}
};

const args = process.argv.slice(2);
const usage = `Usage: bun run verify [journey...]

Builds the production site and drives it in Chrome. Runs every journey by default.

${Object.entries(journeys)
	.map(([name, { about }]) => `  ${name.padEnd(15)}${about}`)
	.join('\n')}`;
if (args.includes('--help')) {
	console.log(usage);
	process.exit();
}
const unknown = args.filter((name) => !Object.hasOwn(journeys, name));
if (unknown.length) {
	console.error(`Unknown journey: ${unknown.join(', ')}\n\n${usage}`);
	process.exit(2);
}
const names = args.length ? [...new Set(args)] : Object.keys(journeys);

const posthog = { token: 'phc_test', host: 'https://ph.invalid' };
// Vite resolves its config from the working directory.
process.chdir(path.resolve(__dirname, '../../..'));
const evidenceRoot = path.join(tmpdir(), 'dillonis-verify-evidence');
fs.mkdirSync(evidenceRoot, { recursive: true });
const evidence = fs.mkdtempSync(path.join(evidenceRoot, 'run-'));
const log = (message) => {
	fs.appendFileSync(path.join(evidence, 'run.log'), `${message}\n`);
	console.log(message);
};

const failures = [];
async function attempt(label, action) {
	try {
		await action();
		return true;
	} catch (error) {
		log(`FAIL ${label}: ${error.stack}`);
		failures.push(label);
		process.exitCode = 1;
		return false;
	}
}

async function step(page, label, action) {
	log(`ACTION ${label}`);
	await action();
	log(`PASS ${label} (${page.url()})`);
}

const link = (page, name) => page.getByRole('link', { name });
const status = (page, text) =>
	page.locator('#status-line').getByText(text, { exact: true });
const press = (page, keys) => page.keyboard.press(keys);

async function tabTo(page, target) {
	const tabStops = await page
		.locator('a[href], button:not(:disabled), [tabindex="0"]')
		.count();
	for (let i = 0; i <= tabStops; i++) {
		if (await target.evaluate((el) => el === document.activeElement)) {
			return;
		}
		await press(page, 'Tab');
	}
	assert.equal(
		await target.evaluate((el) => el === document.activeElement),
		true
	);
}

async function go(page, base, path) {
	const response = await page.goto(`${base}${path}`);
	assert.equal(response?.status(), 200, `HTTP status at ${path}`);
}

// The close event fires after the dialog is hidden. Waiting for it catches a page
// that moves focus late.
async function closeDialog(dialog, action) {
	const state = await dialog.evaluateHandle((el) => {
		const seen = { closed: false };
		el.addEventListener('close', () => (seen.closed = true), { once: true });
		return seen;
	});
	await action();
	await dialog.waitFor({ state: 'hidden' });
	await dialog.page().waitForFunction((seen) => seen.closed, state);
}

async function openLinks(page, base) {
	await step(page, 'Open /links', async () => {
		await go(page, base, '/links');
		assert.equal(await page.title(), 'Links · tushar dahiya');
		await page.getByText('software engineer', { exact: true }).waitFor();
		await link(page, /Open Source Projects/).waitFor();
		await status(page, 'NORMAL').waitFor();
	});
}

async function navigation(page, base) {
	const atProjects = async () => {
		await page.waitForURL(`${base}/projects`);
		await page
			.getByRole('heading', { name: 'Projects', exact: true })
			.waitFor();
		assert.equal(await page.title(), 'Projects · tushar dahiya');
	};
	const atHome = async () => {
		await page.waitForURL(`${base}/`);
		await page
			.getByRole('heading', { name: 'Hi, I’m tushar dahiya' })
			.waitFor();
		assert.equal(await page.title(), 'tushar dahiya');
	};
	const atLinks = async () => {
		// Back restores the live page, so no load event follows it.
		await page.waitForURL(`${base}/links`, { waitUntil: 'commit' });
		await link(page, /Open Source Projects/).waitFor();
	};
	const nav = (name) =>
		page
			.getByRole('navigation', { name: 'Main' })
			.getByRole('link', { name, exact: true });
	await step(page, 'Open home', async () => {
		await go(page, base, '/');
		await atHome();
	});
	await step(page, 'Click Projects on home, then ← home', async () => {
		await nav('Projects').click();
		await atProjects();
		await link(page, /← home/).click();
		await atHome();
	});
	await step(page, 'Click Links on home, then ← home', async () => {
		await nav('Links').click();
		await atLinks();
		await link(page, /← home/).click();
		await atHome();
	});
	await step(page, 'Click :e links.html on home', async () => {
		await link(page, ':e links.html').click();
		await atLinks();
	});
	await openLinks(page, base);
	await step(page, 'Click Open Source Projects', async () => {
		await link(page, /Open Source Projects/).click();
		await atProjects();
	});
	await step(page, 'Return to Links with Back', async () => {
		await page.goBack({ waitUntil: 'commit' });
		await atLinks();
	});
	await step(page, 'Tab to Open Source Projects and press Enter', async () => {
		await tabTo(page, link(page, /Open Source Projects/));
		await press(page, 'Enter');
		await atProjects();
	});
	await step(page, 'Use browser Back', async () => {
		await page.goBack({ waitUntil: 'commit' });
		await atLinks();
	});
	await step(
		page,
		'Open projects from INSERT, go Back, and move on after jj',
		async () => {
			await press(page, 'i');
			await link(page, /Open Source Projects/).click();
			await atProjects();
			await page.goBack({ waitUntil: 'commit' });
			await atLinks();
			await page.locator('#projects:focus').waitFor();
			await page.keyboard.type('jj');
			await status(page, 'NORMAL').waitFor();
			await press(page, 'j');
			await page.locator('#email:focus').waitFor();
		}
	);
	await step(page, 'Type g, o, p on Links', async () => {
		await page.keyboard.type('gop');
		await atProjects();
	});
	await step(page, 'Open an unknown path and follow ← home', async () => {
		const response = await page.goto(`${base}/verify-page-not-found`);
		log(`HTTP ${response?.status()} /verify-page-not-found`);
		assert.equal(response?.status(), 404);
		await page.getByRole('heading', { name: '404', exact: true }).waitFor();
		await page.getByText('Page not found', { exact: true }).waitFor();
		assert.equal(await page.title(), '404 · tushar dahiya');
		await link(page, /← home/).click();
		await atHome();
	});
	await step(page, 'Open /projects directly', async () => {
		await go(page, base, '/projects');
		await atProjects();
	});
}

async function story(page, base, dir) {
	const canvas = page.locator('#story-map canvas');
	const pixels = () => canvas.evaluate((el) => el.toDataURL());
	const stop = (name) =>
		page
			.locator('li[data-current]')
			.getByRole('heading', { name, exact: true });
	await step(page, 'Click Read my whole story on Home', async () => {
		await go(page, base, '/');
		await link(page, 'Read my whole story').click();
		await page.waitForURL(`${base}/story`);
		await page.getByRole('heading', { name: 'My story', level: 1 }).waitFor();
		assert.equal(await page.title(), 'My story · tushar dahiya');
	});
	for (const colorScheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme });
		for (const [width, height] of [
			[1280, 800],
			[320, 650]
		]) {
			await step(
				page,
				`Scroll from Sonipat to New York at ${width}px in ${colorScheme} mode`,
				async () => {
					await page.setViewportSize({ width, height });
					await go(page, base, '/story');
					await checkRendering(page, width, introFonts);
					await stop('Sonipat').waitFor();
					const start = await pixels();
					await page
						.getByRole('heading', { name: 'New York', exact: true })
						.evaluate((el) => {
							const { top } = el.getBoundingClientRect();
							window.scrollBy(0, top - innerHeight * 0.6);
						});
					await stop('New York').waitFor();
					assert.notEqual(await pixels(), start);
					assert.equal(
						await canvas.evaluate((el) => el.getBoundingClientRect().top),
						0
					);
					assert.equal(await fits(page.locator('html')), true);
					await page.screenshot({
						path: path.join(dir, `story-${colorScheme}-${width}.png`)
					});
				}
			);
		}
	}
}

async function blog(page, base) {
	const list = page.locator('#main li a');
	const atBlog = async () => {
		await page.waitForURL(`${base}/blog`);
		await page.getByRole('heading', { name: 'Blog', exact: true }).waitFor();
		assert.equal(await page.title(), 'Blog · tushar dahiya');
	};
	await step(page, 'Click Blog on Home', async () => {
		await go(page, base, '/');
		await popupDestination(page, 'https://tushard.bearblog.dev/blog/', () =>
			link(page, 'Blog').click()
		);
	});
	await step(page, 'Open /blog', async () => {
		await go(page, base, '/blog');
		await atBlog();
	});
	const titles = await list.allTextContents();
	log(`POSTS ${titles.length}`);
	if (titles.length === 0) {
		await page.getByText('Nothing here yet.').waitFor();
	}
	for (const [index, title] of titles.entries()) {
		await step(page, `Read "${title}" and return to all posts`, async () => {
			await list.nth(index).click();
			await page.waitForURL(`${base}/blog/*`);
			await page
				.getByRole('heading', { name: title, exact: true, level: 1 })
				.first()
				.waitFor();
			assert.equal(await page.title(), `${title} · tushar dahiya`);
			assert.equal(await fits(page.locator('html')), true);
			await link(page, /← All posts/).click();
			await atBlog();
		});
	}
}

async function design(page, base, dir) {
	const images = page.locator('#main img');
	await step(page, 'The butterfly moves only while it is playing', async () => {
		const stage = page.locator('#butterfly');
		const moves = async () => {
			const before = await stage.screenshot();
			await page.waitForTimeout(500);
			return !before.equals(await stage.screenshot());
		};
		await go(page, base, '/design');
		// The run asks for reduced motion, so the butterfly starts paused.
		const play = page.getByRole('button', { name: 'Play animation' });
		await play.waitFor();
		assert.equal(await moves(), false);
		await play.click();
		assert.equal(await moves(), true);
		await page.getByRole('button', { name: 'Pause animation' }).click();
		assert.equal(await moves(), false);
	});
	for (const colorScheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme });
		for (const [width, height] of [
			[1280, 800],
			[320, 650]
		]) {
			await step(
				page,
				`Click Design on Home at ${width}px in ${colorScheme} mode`,
				async () => {
					await page.setViewportSize({ width, height });
					await go(page, base, '/');
					await page
						.getByRole('navigation', { name: 'Main' })
						.getByRole('link', { name: 'Design', exact: true })
						.click();
					await page.waitForURL(`${base}/design`);
					await page
						.getByRole('heading', { name: 'Design', exact: true })
						.waitFor();
					assert.equal(await page.title(), 'Design · tushar dahiya');
					await checkRendering(page, width, [
						'Geist Mono Variable 100 900 normal',
						'Geist Variable 100 900 normal'
					]);
					const count = await images.count();
					log(`DESIGNS ${count}`);
					if (count === 0) {
						await page.getByText('Nothing here yet.').waitFor();
					}
					for (let index = 0; index < count; index++) {
						const image = images.nth(index);
						await image.scrollIntoViewIfNeeded();
						const size = await image.evaluate(async (el) => {
							await el.decode();
							return {
								listed: [el.getAttribute('width'), el.getAttribute('height')],
								actual: [String(el.naturalWidth), String(el.naturalHeight)]
							};
						});
						assert.deepEqual(size.listed, size.actual);
					}
					assert.equal(await fits(page.locator('html')), true);
					await page.screenshot({
						path: path.join(dir, `design-${colorScheme}-${width}.png`),
						fullPage: true
					});
				}
			);
		}
	}
}

async function modes(page, base) {
	await openLinks(page, base);
	await step(page, 'Select the mode text and press Shift', async () => {
		const selection = () => page.evaluate(() => String(getSelection()).trim());
		await status(page, 'NORMAL').dblclick();
		assert.equal(await selection(), 'NORMAL');
		await press(page, 'Shift');
		assert.equal(await selection(), 'NORMAL');
	});
	await step(page, 'Use j, j, k in NORMAL mode', async () => {
		await press(page, 'j');
		await page.locator('#github:focus').waitFor();
		await press(page, 'j');
		await page.locator('#twitter:focus').waitFor();
		await press(page, 'k');
		await page.locator('#github:focus').waitFor();
	});
	await step(page, 'Click outside the menu, then press j', async () => {
		await press(page, 'j');
		await status(page, '2:1').waitFor();
		await page.getByText('software engineer', { exact: true }).click();
		await status(page, '1:1').waitFor();
		await press(page, 'j');
		await page.locator('#github:focus').waitFor();
	});
	const dialog = page.getByRole('dialog', { name: 'Keybinds' });
	const keybindsButton = page.getByRole('button', { name: /Keybinds/ });
	await step(page, 'Press ? to open Keybinds and q to close it', async () => {
		await press(page, '?');
		await dialog.getByText('gop', { exact: true }).waitFor();
		await page.keyboard.type('gop');
		assert.equal(new URL(page.url()).pathname, '/links');
		await closeDialog(dialog, () => press(page, 'q'));
		await page.locator('#github:focus').waitFor();
	});
	await step(page, 'Press q and j together', async () => {
		await press(page, '?');
		await dialog.waitFor();
		await closeDialog(dialog, () =>
			Promise.all([press(page, 'q'), press(page, 'j')])
		);
		await page.locator('#twitter:focus').waitFor();
	});
	await step(
		page,
		'Move to Keybinds with j and open it with Enter',
		async () => {
			for (let i = 0; i < 6; i++) {
				await press(page, 'j');
			}
			await keybindsButton.and(page.locator(':focus')).waitFor();
			await press(page, 'Enter');
			await dialog.waitFor();
			await closeDialog(dialog, () => press(page, 'Escape'));
			await keybindsButton.and(page.locator(':focus')).waitFor();
		}
	);
	for (const { entry, mode, exits } of [
		{ entry: 'i', mode: 'INSERT', exits: ['Escape', 'n', 'jj'] },
		{ entry: 'v', mode: 'VISUAL', exits: ['Escape', 'jj'] }
	]) {
		for (const exit of exits) {
			await step(
				page,
				`Press ${entry}, then leave ${mode} with ${exit}`,
				async () => {
					await press(page, entry);
					await status(page, mode).waitFor();
					if (exit === 'jj') {
						await page.keyboard.type(exit);
					} else {
						await press(page, exit);
					}
					await status(page, 'NORMAL').waitFor();
				}
			);
		}
	}
	await step(page, 'Type jgj in INSERT without leaving it', async () => {
		await press(page, 'i');
		await page.keyboard.type('jgj');
		await status(page, 'INSERT').waitFor();
		await press(page, 'Escape');
	});
	await step(
		page,
		'Tab to Keybinds in INSERT, open it with Enter, and move on after jj',
		async () => {
			await press(page, 'i');
			await tabTo(page, keybindsButton);
			await press(page, 'Enter');
			await dialog.waitFor();
			await closeDialog(dialog, () => press(page, 'Escape'));
			await page.keyboard.type('jj');
			await status(page, 'NORMAL').waitFor();
			await press(page, 'k');
			await page.locator('#email:focus').waitFor();
		}
	);
	await step(page, 'Type go, erase o, and complete gop', async () => {
		await page.keyboard.type('go');
		await status(page, 'INSERT').waitFor();
		await press(page, 'Backspace');
		await page.keyboard.type('op');
		await page.waitForURL('**/projects');
		await page
			.getByRole('heading', { name: 'Projects', exact: true })
			.waitFor();
		await status(page, 'NORMAL').waitFor();
	});
}

async function projects(page, base) {
	const button = (name) => page.getByRole('button', { name, exact: true });
	const selected = (name) =>
		button(name)
			.and(page.getByRole('button', { pressed: true }))
			.waitFor();
	await step(page, 'Open /projects and check the first selection', async () => {
		await go(page, base, '/projects');
		await selected('openchaos');
	});
	await step(page, 'Press j and k to change selection', async () => {
		await press(page, 'j');
		await selected('rope-man');
		await press(page, 'k');
		await selected('openchaos');
	});
	for (const key of ['Enter', 'o']) {
		await step(
			page,
			`Press ${key} to open the selected project's GitHub link`,
			() =>
				popupDestination(page, `https://github.com/${handle}/openchaos`, () =>
					press(page, key)
				)
		);
	}
	await step(
		page,
		'Press Enter with rope-man focused and openchaos selected',
		async () => {
			await tabTo(page, button('rope-man'));
			await selected('openchaos');
			await popupDestination(
				page,
				`https://github.com/${handle}/rope-man`,
				() => press(page, 'Enter')
			);
			// A click would have selected rope-man.
			await selected('openchaos');
		}
	);
	await step(page, 'Click 1millionspheres, then press g twice', async () => {
		await button('1millionspheres').click();
		await selected('1millionspheres');
		await page.keyboard.type('gg');
		await selected('openchaos');
	});
	const row = page
		.getByRole('listitem')
		.filter({ has: button('1millionspheres') });
	for (const [name, url] of [
		['GitHub', `https://github.com/${handle}/1millionspheres`],
		[
			'Demo',
			'https://three-ezinstancedmesh2-dynamic-bvh-cmdalhx5.stackblitz.io/'
		]
	]) {
		await step(page, `Click ${name} on 1millionspheres`, () =>
			popupDestination(page, url, () =>
				row.getByRole('link', { name, exact: true }).click()
			)
		);
	}
	await step(page, 'Press Shift+G to select the last project', async () => {
		await press(page, 'Shift+G');
		await selected('6666');
	});
	for (const { name, back } of [
		{
			name: 'k',
			back: async () => {
				const rows = await page.locator('[data-project-index]').count();
				for (let i = 1; i < rows; i++) {
					await press(page, 'k');
				}
			}
		},
		{ name: 'gg', back: () => page.keyboard.type('gg') }
	]) {
		await step(page, `Return to the top of the page with ${name}`, async () => {
			const scrolled = () =>
				page.locator('[data-mode]').evaluate((el) => el.scrollTop);
			assert.ok((await scrolled()) > 0);
			await back();
			await selected('openchaos');
			assert.equal(await scrolled(), 0);
			await press(page, 'Shift+G');
			await selected('6666');
		});
	}
	await step(page, 'Type gxg without jumping to the top', async () => {
		await page.keyboard.type('gxg');
		await selected('6666');
	});
	await step(
		page,
		'Open project keybinds and close them without changing selection',
		async () => {
			const dialog = page.getByRole('dialog', { name: 'Keybinds' });
			await press(page, '?');
			await dialog.getByText('Ctrl+o', { exact: true }).waitFor();
			await press(page, 'k');
			await closeDialog(dialog, () => press(page, 'Enter'));
			await selected('6666');
			const keybindsButton = page.getByRole('button', { name: 'Keybinds' });
			await keybindsButton.click();
			await dialog.waitFor();
			await closeDialog(dialog, () => press(page, 'Escape'));
			await keybindsButton.and(page.locator(':focus')).waitFor();
			await press(page, 'Enter');
			await dialog.waitFor();
			await closeDialog(dialog, () => press(page, 'Escape'));
		}
	);
	await step(page, 'Press Ctrl+o to return home from Projects', async () => {
		await press(page, 'Control+o');
		await page.waitForURL(`${base}/`);
		await page
			.getByRole('heading', { name: 'Hi, I’m tushar dahiya' })
			.waitFor();
	});
}

const fits = (target) =>
	target.evaluate((el) => el.scrollWidth <= el.clientWidth);

async function checkRendering(page, width, fonts) {
	const found = await page.evaluate(async () => {
		await document.fonts.ready;
		const loaded = [];
		for (const { family, status, style, weight } of document.fonts) {
			if (status === 'loaded') {
				loaded.push(`${family.replaceAll('"', '')} ${weight} ${style}`);
			}
		}
		const problems = [];
		const checkImage = async (label, src) => {
			const image = new Image();
			image.src = src;
			await image.decode().catch(() => problems.push(`${label} did not load`));
		};
		// Headless Chrome never requests the favicon itself.
		const favicon = document.querySelector('link[rel="icon"]');
		await checkImage('favicon', favicon?.href ?? '');
		for (const { src } of document.images) {
			await checkImage(src, src);
		}
		// Icons and the sign column are empty elements: a color behind a mask.
		for (const el of document.querySelectorAll('[aria-hidden="true"]:empty')) {
			const { maskImage, backgroundColor } = getComputedStyle(el);
			if (
				!maskImage.startsWith('url(') ||
				backgroundColor === 'rgba(0, 0, 0, 0)' ||
				(el.parentElement.checkVisibility() && !el.offsetHeight)
			) {
				problems.push(`${el.className} is blank`);
			} else {
				await checkImage(el.className, JSON.parse(maskImage.slice(4, -1)));
			}
		}
		return { width: innerWidth, fonts: loaded.sort(), problems };
	});
	// Without the viewport meta tag, a mobile browser lays the page out at 980px.
	assert.deepEqual(found, { width, fonts, problems: [] });
}

const monoFonts = ['JetBrains Mono 400 normal', 'JetBrains Mono 600 normal'];
const introFonts = [
	'Geist Mono Variable 100 900 normal',
	'Geist Variable 100 900 normal'
];

async function appearance(page, base, dir) {
	const devtools = await page.context().newCDPSession(page);
	const screen = page.locator('[data-mode]');
	const statusLine = page.locator('#status-line');
	await step(page, 'The pool moves only while it is playing', async () => {
		const pose = () => page.locator('#swimmer').getAttribute('style');
		const moves = async () => {
			const before = await pose();
			await page.waitForTimeout(300);
			return (await pose()) !== before;
		};
		await go(page, base, '/');
		// The run asks for reduced motion, so the pool starts paused.
		const play = page.getByRole('button', { name: 'Play animation' });
		await play.waitFor();
		assert.equal(await moves(), false);
		await play.click();
		assert.equal(await moves(), true);
		await page.getByRole('button', { name: 'Pause animation' }).click();
		assert.equal(await moves(), false);
	});
	for (const [colorScheme, paper] of [
		['light', 'rgb(255, 255, 255)'],
		['dark', 'rgb(0, 0, 0)']
	]) {
		await page.emulateMedia({ colorScheme });
		for (const [width, height] of [
			[1280, 800],
			[320, 650]
		]) {
			await page.setViewportSize({ width, height });
			// Playwright can't make an open page mobile, which the viewport tag needs.
			await devtools.send('Emulation.setDeviceMetricsOverride', {
				width,
				height,
				deviceScaleFactor: 1,
				mobile: width === 320
			});
			await step(
				page,
				`Home fits ${width}px in ${colorScheme} mode`,
				async () => {
					await go(page, base, '/');
					await checkRendering(page, width, introFonts);
					assert.equal(
						await page
							.locator('body')
							.evaluate((el) => getComputedStyle(el).backgroundColor),
						paper
					);
					assert.equal(await fits(page.locator('html')), true);
					await page.screenshot({
						path: path.join(dir, `home-${colorScheme}-${width}.png`),
						fullPage: true
					});
				}
			);
			await step(
				page,
				`Links and Keybinds fit ${width}px in ${colorScheme} mode`,
				async () => {
					await go(page, base, '/links');
					await checkRendering(page, width, monoFonts);
					assert.equal(
						await screen.evaluate((el) => getComputedStyle(el).backgroundColor),
						paper
					);
					assert.equal(await fits(screen), true);
					assert.equal(
						await statusLine.evaluate(
							(el) => el.getBoundingClientRect().bottom <= innerHeight
						),
						true
					);
					await page.screenshot({
						path: path.join(dir, `links-${colorScheme}-${width}.png`)
					});
					await page.getByRole('button', { name: /Keybinds/ }).click();
					const dialog = page.getByRole('dialog', { name: 'Keybinds' });
					await dialog.waitFor();
					assert.equal(await fits(dialog), true);
					await page.screenshot({
						path: path.join(dir, `keybinds-${colorScheme}-${width}.png`)
					});
					await closeDialog(dialog, () =>
						dialog.getByRole('button', { name: 'Close', exact: true }).click()
					);
				}
			);
			await step(
				page,
				`Project selection stays visible at ${width}px in ${colorScheme} mode`,
				async () => {
					await go(page, base, '/projects');
					await checkRendering(page, width, monoFonts);
					assert.equal(
						await screen.evaluate((el) => getComputedStyle(el).backgroundColor),
						paper
					);
					await press(page, 'Shift+G');
					const last = page.getByRole('button', {
						name: '6666',
						exact: true,
						pressed: true
					});
					await last.waitFor();
					const { top, bottom } = await last.evaluate((el) => {
						const rect = el.getBoundingClientRect();
						return { top: rect.top, bottom: rect.bottom };
					});
					const statusTop = await statusLine.evaluate(
						(el) => el.getBoundingClientRect().top
					);
					assert.ok(
						top >= 0 && bottom <= statusTop,
						`Selected project spans ${top}–${bottom}px; expected it between 0 and the status line at ${statusTop}px`
					);
					assert.equal(await fits(screen), true);
					await page.screenshot({
						path: path.join(dir, `projects-${colorScheme}-${width}.png`)
					});
				}
			);
		}
	}
}

async function popupDestination(page, url, action) {
	const [popup] = await Promise.all([page.waitForEvent('popup'), action()]);
	try {
		await popup.waitForURL(url);
		log(`POPUP ${popup.url()}`);
	} finally {
		await popup.close();
	}
}

async function profileLinks(page, base) {
	await openLinks(page, base);
	// Written out in full, so a mistyped handle in the site's data fails here.
	const profiles = [
		['github', 'ggh', 'https://github.com/gpu004'],
		['twitter', 'gx', 'https://x.com/gpu004'],
		['blog', 'gb', 'https://tushard.bearblog.dev/blog/'],
		['youtube', 'gyt', 'https://www.youtube.com/@bobo5'],
		['linkedin', 'gli', 'https://www.linkedin.com/in/dahiya-tushar/']
	];
	for (const [id, keys, url] of profiles) {
		const target = page.getByRole('link').and(page.locator(`#${id}`));
		for (const { method, action } of [
			{
				method: 'Tab and Enter',
				action: async () => {
					await tabTo(page, target);
					await press(page, 'Enter');
				}
			},
			{ method: 'click', action: () => target.click() },
			{ method: keys, action: () => page.keyboard.type(keys) }
		]) {
			await step(page, `${method} opens ${url}`, () =>
				popupDestination(page, url, action)
			);
		}
	}
	await step(page, 'Inspect the Contact Me mailto destination', async () => {
		assert.equal(
			await link(page, /^Contact Me/).getAttribute('href'),
			'mailto:tushardzig@gmail.com'
		);
	});
}

function readEvents(request) {
	const { origin, pathname } = new URL(request.url());
	const target = `${request.method()} ${origin}${pathname}`;
	try {
		const body = request.postDataBuffer();
		const gzipped = body[0] === 0x1f && body[1] === 0x8b;
		const json = JSON.parse(String(gzipped ? gunzipSync(body) : body));
		return json.batch.map(({ event, properties }) => ({
			target,
			token: json.api_key,
			event,
			url: properties.$current_url,
			link: properties.link,
			personProfile: properties.$process_person_profile
		}));
	} catch {
		return [{ target, event: 'unreadable' }];
	}
}

async function analytics(page, base) {
	const requests = [];
	page.on('request', (request) => {
		if (new URL(request.url()).origin !== base) {
			requests.push(request);
		}
	});
	const pages = [
		{ path: '/', links: [] },
		{ path: '/blog', links: [] },
		{
			path: '/links',
			links: ['github', 'twitter'],
			open: async () => {
				await popupDestination(page, `https://github.com/${handle}`, () =>
					page.locator('#github').click()
				);
				await popupDestination(page, `https://x.com/${handle}`, () =>
					page.keyboard.type('gx')
				);
			}
		},
		{
			path: '/projects',
			links: ['openchaos GitHub', 'openchaos GitHub'],
			open: async () => {
				const url = `https://github.com/${handle}/openchaos`;
				await popupDestination(page, url, () =>
					page.locator('#project-row-0 a').click()
				);
				await page.locator('#project-row-0 button').focus();
				await popupDestination(page, url, () => press(page, 'Enter'));
			}
		}
	];
	for (const { path, open } of pages) {
		await step(page, `Load ${path} and wait for its $pageview`, () =>
			Promise.all([
				page.waitForRequest((request) =>
					request.url().startsWith(`${posthog.host}/e/`)
				),
				go(page, base, path)
			])
		);
		if (open) {
			await step(page, 'Open one link by click and one by keyboard', open);
			await step(page, 'Click Keybinds, which must send nothing', () =>
				page.getByRole('button', { name: /Keybinds/ }).click()
			);
		}
		// PostHog sends its queue on pagehide. Playwright can miss requests from a
		// page that is really closing, so fire the event early. The marker request
		// follows everything PostHog had left to send.
		await step(page, 'Flush the PostHog queue', () =>
			Promise.all([
				page.waitForRequest(`${base}/flushed`),
				page.evaluate(() => {
					window.dispatchEvent(new PageTransitionEvent('pagehide'));
					navigator.sendBeacon('/flushed');
				})
			])
		);
	}
	await step(page, 'Check that nothing else was sent or stored', async () => {
		const events = requests.flatMap(readEvents);
		log(`SENT ${JSON.stringify(events)}`);
		assert.deepEqual(
			events,
			pages.flatMap(({ path, links }) =>
				[undefined, ...links].map((opened) => ({
					target: `POST ${posthog.host}/e/`,
					token: posthog.token,
					event: opened ? 'link_opened' : '$pageview',
					url: `${base}${path}`,
					link: opened,
					personProfile: false
				}))
			)
		);
		assert.deepEqual(await page.context().cookies(), [], 'Cookies');
	});
	page.on('dialog', (dialog) => dialog.accept());
	await step(page, 'Opt this browser out with /?me', async () => {
		requests.length = 0;
		await go(page, base, '/?me');
		assert.equal(page.url(), `${base}/`);
		await go(page, base, '/projects');
		await popupDestination(page, `https://github.com/${handle}/openchaos`, () =>
			page.locator('#project-row-0 a').click()
		);
		// Longer than PostHog holds its queue.
		await page.waitForTimeout(4000);
		assert.deepEqual(requests.flatMap(readEvents), []);
	});
	await step(page, 'Opt back in with /?me=off', () =>
		Promise.all([
			page.waitForRequest((request) =>
				request.url().startsWith(`${posthog.host}/e/`)
			),
			go(page, base, '/?me=off')
		])
	);
}

async function launchChrome() {
	const channel = process.env.VERIFY_BROWSER_CHANNEL || 'chrome';
	try {
		const browser = await chromium.launch({
			channel,
			// Playwright turns off the cache that Back uses for visitors.
			ignoreDefaultArgs: ['--disable-back-forward-cache'],
			// PostHog drops events when navigator.webdriver is set.
			args: ['--disable-blink-features=AutomationControlled']
		});
		log(`BROWSER ${channel} ${browser.version()}`);
		return browser;
	} catch (error) {
		throw new Error(
			`Could not start the "${channel}" browser. Install Google Chrome, or set VERIFY_BROWSER_CHANNEL to another installed browser, such as msedge.\n${error.message}`,
			{ cause: error }
		);
	}
}

async function build(outDir) {
	Object.assign(process.env, {
		NODE_ENV: 'production',
		VITE_POSTHOG_PROJECT_TOKEN: posthog.token,
		VITE_POSTHOG_HOST: posthog.host
	});
	const { createBuilder, version } = await import('vite');
	log(
		`BUILD ${process.cwd()} to ${outDir}, Vite ${version}, Node ${process.version}`
	);
	const builder = await createBuilder(
		{ logLevel: 'warn', build: { outDir, emptyOutDir: true } },
		null
	);
	await builder.buildApp();
}

const contentTypes = {
	'.css': 'text/css',
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.webp': 'image/webp',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2'
};

// Matches Cloudflare Pages, unlike `vite preview`: /projects serves
// projects.html, and an unknown path serves 404.html with status 404.
async function serve(site) {
	const find = (name) => {
		const file = path.join(site, name);
		return fs.statSync(file, { throwIfNoEntry: false })?.isFile() && file;
	};
	const server = createServer((request, response) => {
		const { pathname } = new URL(request.url, 'http://localhost');
		const found =
			find(pathname === '/' ? 'index.html' : pathname) ||
			find(`${pathname}.html`);
		const file = found || find('404.html');
		response.writeHead(found ? 200 : 404, {
			'content-type': contentTypes[path.extname(file || '')] ?? 'text/plain'
		});
		response.end(file ? fs.readFileSync(file) : '');
	});
	await new Promise((listening, reject) => {
		server.once('error', reject);
		server.listen(0, '127.0.0.1', listening);
	});
	return server;
}

async function drive(browser, base, name) {
	log(`JOURNEY ${name}`);
	const dir = path.join(evidence, name);
	fs.mkdirSync(dir);
	const context = await browser.newContext({
		viewport: { width: 1280, height: 800 },
		reducedMotion: 'reduce',
		serviceWorkers: 'block',
		// PostHog drops events from HeadlessChrome.
		userAgent: devices['Desktop Chrome'].userAgent
	});
	await context.route('**/*', (route) => {
		const request = route.request();
		if (new URL(request.url()).origin === base) {
			return route.continue();
		}
		log(`BLOCK EXTERNAL ${request.method()} ${request.url()}`);
		// An empty success keeps popups on their URL and stops PostHog retrying.
		return route.fulfill({ contentType: 'text/plain', body: '' });
	});
	await context.tracing.start({ screenshots: true, snapshots: true });
	const page = await context.newPage();
	page.setDefaultTimeout(12_000);
	page.setDefaultNavigationTimeout(30_000);
	const pageErrors = [];
	const recordError = (message) => {
		pageErrors.push(message);
		log(`PAGE ERROR ${message}`);
	};
	page.on('pageerror', (error) => recordError(error.message));
	page.on('response', (response) => {
		if (
			response.status() >= 400 &&
			new URL(response.url()).origin === base &&
			['script', 'stylesheet', 'font', 'image'].includes(
				response.request().resourceType()
			)
		) {
			recordError(`HTTP ${response.status()} ${response.url()}`);
		}
	});
	const passed = await attempt(name, async () => {
		await journeys[name].run(page, base, dir);
		assert.deepEqual(pageErrors, []);
	});
	await attempt(`${name} snapshot`, async () => {
		fs.writeFileSync(
			path.join(dir, 'final.aria.txt'),
			await page.locator('body').ariaSnapshot()
		);
		await page.screenshot({ path: path.join(dir, 'final.png'), timeout: 5000 });
	});
	await attempt(`${name} trace`, () =>
		context.tracing.stop({ path: path.join(dir, 'trace.zip') })
	);
	await context.close();
	if (passed) {
		log(`PASS ${name}`);
	}
}

async function run() {
	const site = fs.mkdtempSync(path.join(tmpdir(), 'dillonis-verify-build-'));
	// Playwright exits the process on Ctrl+C, which skips finally blocks.
	process.on('exit', () => fs.rmSync(site, { recursive: true, force: true }));
	let browser, server;
	try {
		browser = await launchChrome();
		await build(site);
		server = await serve(site);
		const base = `http://127.0.0.1:${server.address().port}`;
		log(`LISTEN ${base} (PID ${process.pid})`);
		for (const name of names) {
			await drive(browser, base, name);
		}
	} finally {
		server?.close();
		server?.closeAllConnections();
		await browser?.close();
	}
}

void attempt('run', run).then(() => {
	log(
		`${failures.length ? 'FAIL' : 'PASS'} ${(failures.length ? failures : names).join(', ')}`
	);
	log(`EVIDENCE ${evidence}`);
});
