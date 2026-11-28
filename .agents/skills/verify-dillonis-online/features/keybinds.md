# Keybinds help

The **Keybinds** dialog lists the shortcuts for the current page. While it is open, the underlying page's Vim keys do not act on the menu or project selection.

## Sub-features

- `keybinds-open` opens the dialog with `?` or the **Keybinds** button on Home and Projects.
- `keybinds-contents` lists Home shortcuts such as `gop`, or project shortcuts such as Ctrl+o.
- `keybinds-dismiss` closes the dialog and lets the underlying page respond to its shortcuts again.

## How to get to it (user POV)

- On Home or Projects, press `?`.
- On Home, click **Keybinds** or focus it and press Enter. You can reach it with Tab or by pressing `j` past **Contact Me** in **NORMAL**.
- On Projects, use the `?` button at the right end of the status line.
- Press `q`, `?`, or Escape to dismiss the dialog. You can also use the **Close** button.

## Driving it with Playwright

Preconditions: each command starts on the local home page after its doctor passes.

- **Home keyboard entry.** Run `.agents/skills/verify-dillonis-online/verify.cjs modes`. The `?` check looks for `gop` in the dialog and verifies that typing it does not navigate. The `q` check closes the dialog and restores focus to **GitHub**. The run also opens the focused **Keybinds** button with Enter, then closes it with Escape.
- **Project entry.** Run `.agents/skills/verify-dillonis-online/verify.cjs projects`. On Projects, press `?` and look for Ctrl+o. Press `k`, then activate the focused **Close** button with Enter. **6666** stays selected. Tab to the status line's **Keybinds** button and press Enter to open it again. Press Escape to close it.
- **Pointer entry.** Run `.agents/skills/verify-dillonis-online/verify.cjs appearance`. The run clicks **Keybinds**, captures the open dialog, and clicks **Close**.

## Gotchas

- The driver does not separately exercise a second `?` as a dismissal key.
- There is no Keybinds dialog on the 404 page.
