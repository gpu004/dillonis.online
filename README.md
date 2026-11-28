# dillonis.online

Tushar Dahiya's portfolio, inspired by [Dillon Mulroy's site](https://dillonis.online/).

## Run locally

```sh
bun install
bun run dev
```

## Preview the production build

```sh
bun run build
bun run preview
```

## Deploy to Cloudflare Pages

The portfolio is live at [dahiya.pages.dev](https://dahiya.pages.dev/). To upload a new production build, sign in with `bunx wrangler login` if needed, then run:

```sh
bun run build
bunx wrangler pages deploy dist --project-name dahiya --branch main
```

## Browser tests

With `bun run preview` running on port 4173, run:

```sh
bun run test:browser
bun run test:browser --width 390 --height 844
```

Bombadil uses a local Chrome or Chromium installation and prints a trace path after each run.

## PostHog

Set these variables before `bun run build` for Cloudflare Pages, or in the Production environment for Vercel.

- `VITE_POSTHOG_PROJECT_TOKEN` is the public browser project token from PostHog.
- `VITE_POSTHOG_HOST` is the project's ingestion URL, such as `https://us.i.posthog.com` or `https://eu.i.posthog.com`.

Production builds with both variables capture anonymous page views, including client-side navigation.
