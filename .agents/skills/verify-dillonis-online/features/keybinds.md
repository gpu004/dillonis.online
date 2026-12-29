# Keybinds help

The **Keybinds** dialog lists the shortcuts for the current page. While it is open, the underlying page's Vim keys do not act on the menu or project selection.

## Sub-features

- `keybinds-open` opens the dialog with `?` or the **Keybinds** button on Links and Projects.
- `keybinds-contents` lists Links shortcuts such as `gop`, or project shortcuts such as Ctrl+o.
- `keybinds-dismiss` closes the dialog and lets the underlying page respond to its shortcuts again.

## How to get to it (user POV)

- On Links or Projects, press `?`.
- On Links, click **Keybinds** or focus it and press Enter. You can reach it with Tab or by pressing `j` past **Contact Me** in **NORMAL**.
- On Projects, use the `?` button at the right end of the status line.
- Press `q`, `?`, or Escape to dismiss the dialog. You can also use the **Close** button.

## Driving it with Playwright

- **Links keyboard entry.** Run `bun run verify modes`. The `?` check looks for `gop` in the dialog and verifies that typing it does not navigate. The `q` check closes the dialog and restores focus to **GitHub**. Pressing `q` and `j` together closes the dialog and still moves. The run also opens the focused **Keybinds** button with Enter, then closes it with Escape.
- **Project entry.** Run `bun run verify projects`. On Projects, press `?` and look for Ctrl+o. Press `k`, then activate the focused **Close** button with Enter. **6666** stays selected. Click the status line's **Keybinds** button, close the dialog with Escape, then reopen it with Enter from the same button.
- **Pointer entry.** Run `bun run verify appearance`. The run clicks **Keybinds**, captures the open dialog, and clicks **Close**.

## Gotchas

- The driver does not separately exercise a second `?` as a dismissal key.
- There is no Keybinds dialog on the 404 page.
