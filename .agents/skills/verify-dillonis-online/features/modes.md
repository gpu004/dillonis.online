# Vim keyboard modes

Visitors can move keyboard focus through the home menu, including the **Keybinds** button. The menu prints a shortcut next to each link. The status line names the active mode.

## Sub-features

- `mode-focus` moves focus between menu links with `j` and `k`.
- `mode-insert` enters **INSERT** and returns to **NORMAL**.
- `mode-visual` enters **VISUAL** and leaves with Escape or `jj`.
- `mode-edit` erases a shortcut character before completing the shortcut.

## How to get to it (user POV)

- On `/`, press `j` or `k` in **NORMAL**.
- Press `i` to enter **INSERT**. Press Escape, `n`, or two quick `j` presses to leave.
- Press `v` in **NORMAL** to enter **VISUAL**. Press Escape or `jj` to leave.
- Type the first letters of a shortcut in **NORMAL**. Use Backspace to remove the last letter.

## Driving it with Playwright

Preconditions: start at `/` in **NORMAL** with no link focused.

Run `.agents/skills/verify-dillonis-online/verify.cjs modes`. The command checks:

- **Focus.** Press `j`, `j`, then `k`. Focus moves to **GitHub**, **X (Twitter)**, then **GitHub**.
- **Keybinds focus.** Move past **Contact Me** to the **Keybinds** button with `j`. See [Keybinds help](keybinds.md) for the dialog checks in the same run.
- **Mode changes.** Enter **INSERT** with `i` and try Escape, `n`, and `jj` in separate rounds. Each round ends in **NORMAL**. Repeat in **VISUAL** with Escape and `jj`.
- **Edit.** Type `go` and confirm **INSERT**. Press Backspace and type `op`. The **Projects** page opens and the mode returns to **NORMAL**.

## Gotchas

- Type `jj` as a pair. If the presses are 200 ms or more apart, they don't exit.
- The final screenshot is the **Projects** page. Use the trace to see the earlier mode transitions.
