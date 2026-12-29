# Profile and contact links

The menu on `/links` links to public profiles and an email address. Its Blog and Projects items stay on this site, so the blog and navigation journeys cover them. Each item shows its shortcut beside the label.

## Sub-features

- `profile-click` opens the intended destination in a new tab.
- `profile-shortcut` opens the same destination from its Vim shortcut.
- `profile-contact` exposes the contact address as a `mailto:` link.

## How to get to it (user POV)

- Open `/links`. Click a menu link, or focus it with Tab and press Enter.
- In **NORMAL**, type `ggh` for **GitHub**, `gx` for **𝕏 dot com, the everything app™**, `gyt` for **YouTube**, and `gli` for **LinkedIn**.
- Choose **Contact Me** or type `gcm` to open a compose window with your mail handler.

## Driving it with Playwright

Preconditions: start at `/links` in **NORMAL**. The browser intercepts third-party requests.

Run `bun run verify profile-links`. The command checks:

- **Profiles.** Open each of the four links with Tab and Enter, a click, and its shortcut. All three actions produce a new tab for that profile's URL. Check the `POPUP` entries in `run.log`.
- **Contact address.** Inspect the real **Contact Me** link in the browser. It must point to `mailto:tushardzig@gmail.com`.

## Gotchas

- Report the compose window and `gcm` as unchecked. Testing either needs an isolated mail handler. A working `mailto:` link doesn't prove the OS handled it.
- The browser blocks outbound page requests after recording the attempted URL. A successful check doesn't prove the external content loaded.
