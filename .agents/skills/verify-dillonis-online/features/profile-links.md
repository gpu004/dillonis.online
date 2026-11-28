# Profile and contact links

The home menu links to public profiles, a blog, and an email address. Each item shows its shortcut beside the label.

## Sub-features

- `profile-click` opens the intended destination in a new tab.
- `profile-shortcut` opens the same destination from its Vim shortcut.
- `profile-contact` exposes the contact address as a `mailto:` link.

## How to get to it (user POV)

- Open `/`. Click a menu link, or focus it with Tab and press Enter.
- In **NORMAL**, type `ggh` for **GitHub**, `gx` for **X (Twitter)**, `gb` for **Blog**, `gyt` for **YouTube**, and `gli` for **LinkedIn**.
- Choose **Contact Me** or type `gcm` to open a compose window with your mail handler.

## Driving it with Playwright

Preconditions: start at `/` in **NORMAL**. The browser intercepts third-party requests.

Run `.agents/skills/verify-dillonis-online/verify.cjs profile-links`. The command checks:

- **Profiles.** Open each of the five links with Tab and Enter, a click, and its shortcut. All three actions produce a new tab for that profile's URL. Check the `POPUP` entries in `run.log`.
- **Contact address.** Inspect the real **Contact Me** link in the browser. It must point to `mailto:tushardzig@gmail.com`.

## Gotchas

- Report the compose window and `gcm` as unchecked. Testing either needs an isolated mail handler. A working `mailto:` link doesn't prove the OS handled it.
- The browser blocks outbound page requests after recording the attempted URL. A successful check doesn't prove the external content loaded.
