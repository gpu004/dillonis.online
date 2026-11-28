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

## Browser tests

With `bun run preview` running on port 4173, run:

```sh
bun run test:browser
bun run test:browser --width 390 --height 844
```

Bombadil uses a local Chrome or Chromium installation and prints a trace path after each run.
