# dillonis.online

Tushar Dahiya's portfolio, inspired by [Dillon Mulroy's site](https://dillonis.online/).

## Run locally

```sh
bun install
bun run dev
```

## Write a post

Blog links open the Bear Blog for now. Once `posts/` has posts, set `blogHref` in `src/menu-data.ts` to `blogPath`.

Add a Markdown file to `posts/`. Its name is the URL, so `posts/failing-fast.md` becomes `/blog/failing-fast`. Start it with:

```md
---
title: Failing fast
date: 2026-11-28
description: Optional summary for search engines.
---
```

Put images in `static/` and link to them as `/name.png`. The build fails with the line number on anything it can't render, such as raw HTML or footnotes.

The homepage text is in `src/intro-data.ts`. It lists the first five projects in `src/project-data.ts`. The pool's figures are in `src/pool-view.ts`, their movement in `src/pool.ts`, and the water shader in `src/water.ts`.

## Share a design

Put the image in `static/designs/` and add it to `src/design-data.ts` with its title, size and description. `by` credits another designer, and `url` links the title. `/design` shows them in that order. `credits` links the work a design builds on.

The swallowtail is an entry with `live` instead of an image. `src/butterfly.ts` draws it from `static/designs/swallowtail.webp`, the left half of [a photo by Didier Descouens](https://commons.wikimedia.org/wiki/File:Papilio_machaon_MHNT_CUT_2013_3_11_Cahors_Female_Dorsal.jpg), cut out from its background. That file stays under CC BY-SA 4.0, so keep the credit.

## Tell the story

`/story` is written in `src/story-data.ts`. Each stop has a place, its coordinates, and optional dates and paragraphs; the plane on the map flies through them in order. `src/story-map.ts` draws the map from `src/map.json`, which holds [Natural Earth](https://www.naturalearthdata.com/) coastlines and rivers.

## Preview the production build

```sh
bun run build
bun run preview
```

## Deploy to Cloudflare Pages

GitHub Actions deploys pushes to `main` to [dahiya.pages.dev](https://dahiya.pages.dev/) once lint, type checks, `bun run test`, `bun run verify`, and `bun run test:browser` pass. A daily scheduled workflow also runs a 3-minute Bombadil pass. The deploy workflow uses the `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` repository secrets.

To deploy manually, sign in with `bunx wrangler login` if needed, then run:

```sh
bun run build
bunx wrangler pages deploy dist --project-name dahiya --branch main
```

## Browser tests

`bun run verify` builds the production site and checks it in Chrome. `bun run verify --help` lists the journeys.

With `bun run preview --host 127.0.0.1 --port 4173` running, run:

```sh
bun run test:browser
bun run test:browser --width 390 --height 844
```

Bombadil uses a local Chrome or Chromium installation and prints a trace path after each run.

## PostHog

For automated Cloudflare Pages builds, set these in **Settings → Secrets and variables → Actions → Variables** in GitHub. For manual builds, set them before `bun run build`.

- `VITE_POSTHOG_PROJECT_TOKEN` is the public browser project token from PostHog.
- `VITE_POSTHOG_HOST` is the project's ingestion URL, such as `https://us.i.posthog.com` or `https://eu.i.posthog.com`.

Production builds with both variables capture anonymous page views, including client-side navigation, and a `link_opened` event when a visitor opens an outbound link by click or keyboard.

To leave your own visits out, open `/?me` once in each browser you use. Open `/?me=off` to undo it.
