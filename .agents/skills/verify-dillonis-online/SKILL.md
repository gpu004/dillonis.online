---
name: verify-dillonis-online
description: Drive the production build of dillonis.online in a local browser and capture proof of portfolio navigation, Vim shortcuts, project selection, outbound links, responsive layout, and PostHog page views. Use after changes to the site's UI, routing, build, or analytics.
---

# Verify dillonis.online

```bash
bun install --frozen-lockfile
bun run verify --help
bun run verify navigation modes
```

Use Node 22.18 or later. The [feature map](features/README.md) says what each journey covers and what it leaves unchecked. For random exploration instead of named journeys, use `bun run test:browser`, which needs the preview server described in the [README](../../../README.md#browser-tests).

## Evidence

The `EVIDENCE` line names the run's evidence directory. CI uploads the same files as the `verify-evidence` artifact.

- `run.log` records each action, its result, popup URLs, and blocked external requests.
- `<journey>/trace.zip` holds every intermediate page state. Open it with `bunx playwright show-trace <path>`.
- `<journey>/final.png` and `final.aria.txt` show only the last page, or the page at the point of failure.

Report the journeys you ran. A matching popup proves that the site started the navigation, not that the third-party page is available.

When you change a journey, use real key presses and clicks. Don't set route, mode, or selection state from JavaScript.
