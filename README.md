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

GitHub Actions deploys pushes to `main` to [dahiya.pages.dev](https://dahiya.pages.dev/) once lint and type checks pass. The workflow uses the `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` repository secrets.

To deploy manually, sign in with `bunx wrangler login` if needed, then run:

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

For automated Cloudflare Pages builds, set these in **Settings → Secrets and variables → Actions → Variables** in GitHub. For manual builds, set them before `bun run build`. For Vercel, set them in the Production environment.

- `VITE_POSTHOG_PROJECT_TOKEN` is the public browser project token from PostHog.
- `VITE_POSTHOG_HOST` is the project's ingestion URL, such as `https://us.i.posthog.com` or `https://eu.i.posthog.com`.

Production builds with both variables capture anonymous page views, including client-side navigation.
