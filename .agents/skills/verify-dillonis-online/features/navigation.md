# Portfolio navigation

Home introduces Tushar and links to Blog, Projects and Links. Visitors can open the project list from home or from the menu on `/links`, or go straight to it by URL. They can return from Projects with the home link, Ctrl+o, or go back with the browser's Back button.

## Sub-features

- `nav-menu` opens projects by click, Tab and Enter, or `gop`.
- `nav-direct` renders projects when the browser starts on `/projects`.
- `nav-home` returns to the portfolio by link, Ctrl+o, or browser Back.
- `nav-not-found` shows an HTTP 404 page with a way home.

## How to get to it (user POV)

- Open `/`. Click **Projects**, or click **Links** for the menu.
- Open `/links`. Click **Open Source Projects**, tab to the link and press Enter, or type `gop`.
- Open `/projects` in the address bar. Click **← home** or press Ctrl+o to return home.
- Open an unknown URL such as `/verify-page-not-found`. Click **← home**.

## Driving it with Playwright

Preconditions: the browser starts on the local home page.

Run `bun run verify navigation`. The command checks:

- **Home entry.** Click **Projects** and **Links** on home, and return from each with **← home**.
- **Menu entry.** On `/links`, click **Open Source Projects** and return with Back. Reopen projects with Tab and Enter and return with Back. Click the link again in **INSERT**, return with Back, and leave with `jj`. The link still has focus, so `j` moves to **Contact Me**. Then type `gop`. Each entry shows the **Projects** heading on `/projects`.
- **Recovery.** Load `/verify-page-not-found`. Require HTTP 404, **Page not found**, and a **← home** link that returns home.
- **Direct entry.** Load `/projects`. Require HTTP 200 and the **Projects** heading. Look for that heading and **← home** in the final accessibility snapshot.

## Gotchas

- Run `bun run verify projects` to check the Ctrl+o return path. The Projects page returns to `/` and shows the introduction.
- A URL change alone does not prove that the page rendered.
- The local server copies how Cloudflare Pages serves clean URLs and `404.html`. It does not check a deployed host.
