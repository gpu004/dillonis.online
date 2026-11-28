---
name: verify-dillonis-online
description: Drive dillonis.online in a local browser and capture proof of portfolio navigation, Vim shortcuts, project selection, outbound links, and responsive layout. Use after changes to the site's UI or routing.
---

# Verify dillonis.online

Read the [feature map](features/README.md) and pick the journeys affected by the change. This skill targets the Effect UI and Vite site. Use it for a named journey and a browser trace. The repo's separate `bun run test:browser` command uses Bombadil to explore the app and check invariants on port `4173`.

## Launch

From the repo root, use Bun, npm, and a Node release supported by Vite 8, such as Node 22.12 or later in the 22.x series. Use an installed Google Chrome or install Playwright Chromium. The site needs no credentials, database, or seed commands. The project list ships with the source.

```bash
bun install --frozen-lockfile
bun run build

tool_dir=$(mktemp -d "${TMPDIR:-/tmp}/dillonis-browser.XXXXXX")
export PLAYWRIGHT_DIR="$tool_dir"
npm install --prefix "$tool_dir" --no-package-lock --no-save playwright@1.58.2
export VERIFY_BROWSER_CHANNEL=chrome
```

If you don't have Chrome, replace the last line with these commands:

```bash
unset VERIFY_BROWSER_CHANNEL
export PLAYWRIGHT_BROWSERS_PATH="$tool_dir/browsers"
"$tool_dir/node_modules/.bin/playwright" install chromium
```

Each `verify.cjs` invocation launches the same Vite config as `bun run dev`. It binds to a fresh loopback port, then opens a disposable browser. It stops if the port is taken. No run attaches to an existing dev server, a signed-in browser, or the live site.

## Doctor

Run this first when startup or browser behavior looks wrong:

```bash
.agents/skills/verify-dillonis-online/verify.cjs doctor
```

The doctor checks its own listener and loads `/` without pressing keys or clicking links. Wait for `READY`: the page must return HTTP 200 and show the title `Tushar Dahiya`, the **Open Source Projects** link, and `NORMAL` in the status line. The log records the source directory, Vite version, and browser version. If the check fails, read the error in `run.log` before driving anything. Every journey runs the same doctor on its own instance.

## Drive

```bash
.agents/skills/verify-dillonis-online/verify.cjs navigation
.agents/skills/verify-dillonis-online/verify.cjs modes
.agents/skills/verify-dillonis-online/verify.cjs projects
.agents/skills/verify-dillonis-online/verify.cjs profile-links
.agents/skills/verify-dillonis-online/verify.cjs appearance
```

The driver uses real Playwright key presses and clicks. Read the matching feature file for the expected URL, visible state, or new tab. Use the optional second argument to point at an isolated checkout with its dependencies installed. The driver reports the source directory it actually uses.

## Evidence

The `EVIDENCE` line names a unique run directory under `${TMPDIR:-/tmp}/dillonis-verify-evidence/`. Set `VERIFY_EVIDENCE_DIR` before launch to choose another parent directory.

- `run.log` records attempted actions, pass or fail, resulting URLs, and outbound requests.
- `trace.zip` records the browser actions and intermediate page states. Inspect it with `"$tool_dir/node_modules/.bin/playwright" show-trace "$proof/trace.zip"` after setting `proof` to the printed path.
- `final.aria.txt` and `final.png` show the last page. Use the trace for a step that ends on an earlier page or for a failed action.
- `appearance` also saves Home, Keybinds, and Projects screenshots for each tested width and color scheme.

Report the journey and entry points you actually drove. Use the real UI. Don't set route, mode, or selection state from JavaScript. For an outbound link, require a browser navigation to the intended destination in a new tab. The driver logs the request and fulfills it locally at the network boundary. A matching popup proves the site initiated navigation, not that the third-party page is available. The email check never starts a mail client or sends a message.

## Cleanup

The driver closes the browser and its own Vite server and removes its Vite cache before it exits, including on assertion failure. Check that the port on the `LISTEN` line is closed and that the `CACHE` path is gone. The artifacts on the `EVIDENCE` line must still exist. If a force-stopped run leaves a listener, check its owner against the logged PID before stopping it. Don't stop unrelated Vite or Chrome processes.

After you finish reviewing the trace, remove the temporary dependency directory with `rm -rf -- "$tool_dir"`. Keep the evidence directory.

## Helpers

[`verify.cjs`](verify.cjs) is the executable entry point for `doctor`, `navigation`, `modes`, `projects`, `profile-links`, and `appearance`. It exits nonzero on a failed check. The repo's dependencies and the separate `PLAYWRIGHT_DIR` must already be installed.
