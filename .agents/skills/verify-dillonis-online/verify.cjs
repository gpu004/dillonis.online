#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { createServer: reservePort } = require('node:net');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const journeys = {
	doctor: null,
	navigation,
	modes,
	projects,
	appearance,
	'profile-links': profileLinks
};
const [journey, appDir = '.'] = process.argv.slice(2);
if (!Object.hasOwn(journeys, journey) || !process.env.PLAYWRIGHT_DIR) {
	console.error(
		'Set PLAYWRIGHT_DIR and run verify.cjs doctor|navigation|modes|projects|appearance|profile-links [app-dir]'
	);
	process.exit(2);
}

const root = fs.realpathSync(appDir);
const evidenceRoot = resolve(
	process.env.VERIFY_EVIDENCE_DIR || join(tmpdir(), 'dillonis-verify-evidence')
);
fs.mkdirSync(evidenceRoot, { recursive: true });
const evidence = fs.mkdtempSync(join(evidenceRoot, `${journey}-`));
const log = (message) => {
	fs.appendFileSync(join(evidence, 'run.log'), `${message}\n`);
	console.log(message);
};

async function step(page, label, action) {
	log(`ACTION ${label}`);
	await action();
	log(`PASS ${label} (${page.url()})`);
}

const link = (page, name) => page.getByRole('link', { name });
const status = (page, mode) =>
	page.locator('#status-line').getByText(mode, { exact: true });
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

async function doctor(page, base, vite, pageErrors) {
	assert.equal(vite.httpServer.listening, true);
	await go(page, base, '/');
	assert.equal(await page.title(), 'Tushar Dahiya');
	await page.getByText('software engineer', { exact: true }).waitFor();
	await link(page, /Open Source Projects/).waitFor();
	await status(page, 'NORMAL').waitFor();
	assert.deepEqual(pageErrors, []);
	log(`READY ${base} serves the portfolio home from this run's listener`);
}

async function navigation(page, base) {
	const atProjects = async () => {
		await page.waitForURL(`${base}/projects`);
		await page
			.getByRole('heading', { name: 'Projects', exact: true })
			.waitFor();
	};
	const atHome = async () => {
		await page.waitForURL(`${base}/`);
		await link(page, /Open Source Projects/).waitFor();
	};
	await step(page, 'Click Open Source Projects', async () => {
		await link(page, /Open Source Projects/).click();
		await atProjects();
	});
	await step(page, 'Click ← home', async () => {
		await link(page, /← home/).click();
		await atHome();
	});
	await step(page, 'Tab to Open Source Projects and press Enter', async () => {
		await tabTo(page, link(page, /Open Source Projects/));
		await press(page, 'Enter');
		await atProjects();
	});
	await step(page, 'Use browser Back', async () => {
		await page.goBack();
		await atHome();
	});
	await step(page, 'Type g, o, p on home', async () => {
		await page.keyboard.type('gop');
		await atProjects();
	});
	await step(page, 'Open an unknown path and follow ← home', async () => {
		const response = await page.goto(`${base}/verify-page-not-found`);
		log(`HTTP ${response?.status()} /verify-page-not-found`);
		assert.equal(response?.status(), 404);
		await page.getByRole('heading', { name: '404', exact: true }).waitFor();
		await page.getByText('Page not found', { exact: true }).waitFor();
		await link(page, /← home/).click();
		await atHome();
	});
	await step(page, 'Open /projects directly', async () => {
		await go(page, base, '/projects');
		await atProjects();
	});
}

async function modes(page) {
	await step(page, 'Use j, j, k in NORMAL mode', async () => {
		await press(page, 'j');
		await page.locator('#github:focus').waitFor();
		await press(page, 'j');
		await page.locator('#twitter:focus').waitFor();
		await press(page, 'k');
		await page.locator('#github:focus').waitFor();
	});
	const dialog = page.getByRole('dialog', { name: 'Keybinds' });
	const keybindsButton = page.getByRole('button', { name: /Keybinds/ });
	await step(page, 'Press ? to open Keybinds and q to close it', async () => {
		await press(page, '?');
		await dialog.getByText('gop', { exact: true }).waitFor();
		await page.keyboard.type('gop');
		assert.equal(new URL(page.url()).pathname, '/');
		await press(page, 'q');
		await dialog.waitFor({ state: 'hidden' });
		await page.locator('#github:focus').waitFor();
	});
	await step(
		page,
		'Move to Keybinds with j and open it with Enter',
		async () => {
			for (let i = 0; i < 7; i++) {
				await press(page, 'j');
			}
			await keybindsButton.and(page.locator(':focus')).waitFor();
			await press(page, 'Enter');
			await dialog.waitFor();
			await press(page, 'Escape');
			await dialog.waitFor({ state: 'hidden' });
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
				popupDestination(page, 'https://github.com/gpu004/openchaos', () =>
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
			await popupDestination(page, 'https://github.com/gpu004/rope-man', () =>
				press(page, 'Enter')
			);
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
		['GitHub', 'https://github.com/gpu004/1millionspheres'],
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
	await step(
		page,
		'Open project keybinds and close them without changing selection',
		async () => {
			const dialog = page.getByRole('dialog', { name: 'Keybinds' });
			await press(page, '?');
			await dialog.getByText('Ctrl+o', { exact: true }).waitFor();
			await press(page, 'k');
			await press(page, 'Enter');
			await dialog.waitFor({ state: 'hidden' });
			await selected('6666');
			const keybindsButton = page.getByRole('button', { name: 'Keybinds' });
			await keybindsButton.click();
			await dialog.waitFor();
			await press(page, 'Escape');
			await dialog.waitFor({ state: 'hidden' });
			await keybindsButton.and(page.locator(':focus')).waitFor();
			await press(page, 'Enter');
			await dialog.waitFor();
			await press(page, 'Escape');
			await dialog.waitFor({ state: 'hidden' });
		}
	);
	await step(page, 'Press Ctrl+o to return home from Projects', async () => {
		await press(page, 'Control+o');
		await page.waitForURL(`${base}/`);
		await link(page, /Open Source Projects/).waitFor();
	});
}

const fits = (target) =>
	target.evaluate((el) => el.scrollWidth <= el.clientWidth);

async function appearance(page, base) {
	const screen = page.locator('[data-mode]');
	const statusLine = page.locator('#status-line');
	for (const [colorScheme, background] of [
		['light', 'rgb(239, 241, 245)'],
		['dark', 'rgb(36, 39, 58)']
	]) {
		await page.emulateMedia({ colorScheme });
		for (const [width, height] of [
			[1280, 800],
			[320, 650]
		]) {
			await page.setViewportSize({ width, height });
			await step(
				page,
				`Home and Keybinds fit ${width}px in ${colorScheme} mode`,
				async () => {
					await go(page, base, '/');
					await page.evaluate(() => document.fonts.ready);
					assert.equal(
						await screen.evaluate((el) => getComputedStyle(el).backgroundColor),
						background
					);
					assert.equal(await fits(screen), true);
					assert.equal(
						await statusLine.evaluate(
							(el) => el.getBoundingClientRect().bottom <= innerHeight
						),
						true
					);
					await page.screenshot({
						path: join(evidence, `home-${colorScheme}-${width}.png`)
					});
					await page.getByRole('button', { name: /Keybinds/ }).click();
					const dialog = page.getByRole('dialog', { name: 'Keybinds' });
					await dialog.waitFor();
					assert.equal(await fits(dialog), true);
					await page.screenshot({
						path: join(evidence, `keybinds-${colorScheme}-${width}.png`)
					});
					await dialog
						.getByRole('button', { name: 'Close', exact: true })
						.click();
					await dialog.waitFor({ state: 'hidden' });
				}
			);
			await step(
				page,
				`Project selection stays visible at ${width}px in ${colorScheme} mode`,
				async () => {
					await go(page, base, '/projects');
					await page.evaluate(() => document.fonts.ready);
					assert.equal(
						await screen.evaluate((el) => getComputedStyle(el).backgroundColor),
						background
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
						path: join(evidence, `projects-${colorScheme}-${width}.png`)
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

async function profileLinks(page) {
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

async function localPort() {
	const probe = reservePort();
	return new Promise((resolve, reject) => {
		probe.once('error', reject);
		probe.listen(0, '127.0.0.1', () => {
			const { port } = probe.address();
			probe.close((error) => (error ? reject(error) : resolve(port)));
		});
	});
}

async function run() {
	const scratch = fs.mkdtempSync(join(tmpdir(), 'dillonis-vite-'));
	let vite, browser, context, page, tracing;
	try {
		const fromApp = createRequire(join(root, 'package.json'));
		const { createServer, version } = await import(
			pathToFileURL(fromApp.resolve('vite')).href
		);
		const fromTools = createRequire(
			resolve(process.env.PLAYWRIGHT_DIR, 'package.json')
		);
		const { chromium } = fromTools('playwright');
		process.chdir(root);
		log(
			`SOURCE ${root}, package ${fromApp('./package.json').version}, Vite ${version}, Node ${process.version}`
		);
		vite = await createServer({
			root,
			cacheDir: scratch,
			server: {
				host: '127.0.0.1',
				port: await localPort(),
				strictPort: true,
				hmr: false
			}
		});
		await vite.listen();
		const base = `http://127.0.0.1:${vite.httpServer.address().port}`;
		log(`LISTEN ${base} (PID ${process.pid})`);
		log(`CACHE ${scratch}`);
		const channel = process.env.VERIFY_BROWSER_CHANNEL;
		browser = await chromium.launch(channel ? { channel } : {});
		log(`BROWSER ${channel || 'Playwright Chromium'} ${browser.version()}`);
		context = await browser.newContext({
			viewport: { width: 1280, height: 800 },
			reducedMotion: 'reduce',
			serviceWorkers: 'block'
		});
		await context.route('**/*', (route) => {
			const request = route.request();
			if (new URL(request.url()).origin === base) {
				return route.continue();
			}
			log(`BLOCK EXTERNAL ${request.method()} ${request.url()}`);
			if (
				['profile-links', 'projects'].includes(journey) &&
				request.isNavigationRequest()
			) {
				return route.fulfill({
					contentType: 'text/plain',
					body: 'External destination blocked by local verification'
				});
			}
			return route.abort();
		});
		await context.tracing.start({ screenshots: true, snapshots: true });
		tracing = true;
		page = await context.newPage();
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
				['script', 'stylesheet'].includes(response.request().resourceType())
			) {
				recordError(`HTTP ${response.status()} ${response.url()}`);
			}
		});
		await doctor(page, base, vite, pageErrors);
		await journeys[journey]?.(page, base);
		assert.deepEqual(pageErrors, []);
	} catch (error) {
		log(`FAIL ${journey}: ${error.stack}`);
		process.exitCode = 1;
	} finally {
		try {
			if (page) {
				try {
					fs.writeFileSync(
						join(evidence, 'final.aria.txt'),
						await page.locator('body').ariaSnapshot()
					);
					await page.screenshot({
						path: join(evidence, 'final.png'),
						timeout: 5000
					});
				} finally {
					if (tracing) {
						await context.tracing.stop({ path: join(evidence, 'trace.zip') });
					}
				}
			}
		} finally {
			try {
				await browser?.close();
			} finally {
				try {
					vite?.httpServer.closeAllConnections();
					await vite?.close();
				} finally {
					fs.rmSync(scratch, { recursive: true, force: true });
				}
			}
		}
	}
}

log(`EVIDENCE ${evidence}`);
run()
	.then(() => {
		log('CLEANUP browser and server closed');
		if (!process.exitCode) {
			log(`PASS ${journey}`);
		}
	})
	.catch((/** @type {unknown} */ error) => {
		log(`FAIL cleanup: ${error.stack}`);
		process.exitCode = 1;
	});
