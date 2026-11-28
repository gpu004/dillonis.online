# Portfolio navigation

Visitors can open the project list from home or go straight to it by URL. They can return from Projects with the home link, Ctrl+o, or the browser's Back button if they came from home.

## Sub-features

- `nav-menu` opens projects by click, Tab and Enter, or `gop`.
- `nav-direct` renders projects when the browser starts on `/projects`.
- `nav-home` returns to the portfolio by link, Ctrl+o, or browser Back.
- `nav-not-found` shows an HTTP 404 page with a way home.

## How to get to it (user POV)

- Open `/`. Click **Open Source Projects**, tab to the link and press Enter, or type `gop`.
- Open `/projects` in the address bar. Click **← home** or press Ctrl+o to return to the portfolio.
- Open an unknown URL such as `/verify-page-not-found`. Click **← home**.

## Driving it with Playwright

Preconditions: the browser starts in **NORMAL** on the local home page.

Run `.agents/skills/verify-dillonis-online/verify.cjs navigation`. The command checks:

- **Menu entry.** Click **Open Source Projects**, then use **← home**. Reopen projects with Tab and Enter, return with Back, then type `gop`. Each entry shows the **Projects** heading on `/projects`.
- **Recovery.** Load `/verify-page-not-found`. Require HTTP 404, **Page not found**, and a **← home** link that returns to the menu.
- **Direct entry.** Load `/projects`. Require HTTP 200 and the **Projects** heading. Look for that heading and **← home** in the final accessibility snapshot.

## Gotchas

- Run `.agents/skills/verify-dillonis-online/verify.cjs projects` to check the Ctrl+o return path. The Projects page returns to `/` and shows the home menu.
- A URL change alone does not prove that the page rendered.
- The 404 check is for the local server. It does not check a deployed host's rewrite rules.
