# Vim keyboard modes

Visitors can move keyboard focus through the Links menu, including the **Keybinds** button. The menu prints a shortcut next to each link. The status line names the active mode.

## Sub-features

- `mode-focus` moves focus between menu links with `j` and `k`.
- `mode-insert` enters **INSERT** and returns to **NORMAL**.
- `mode-visual` enters **VISUAL** and leaves with Escape or `jj`.
- `mode-edit` erases a shortcut character before completing the shortcut.

## How to get to it (user POV)

- On `/links`, press `j` or `k` in **NORMAL**.
- Press `i` to enter **INSERT**. Press Escape, `n`, or two quick `j` presses to leave.
- Press `v` in **NORMAL** to enter **VISUAL**. Press Escape or `jj` to leave.
- Type the first letters of a shortcut in **NORMAL**. Use Backspace to remove the last letter.

## Driving it with Playwright

Preconditions: start at `/links` in **NORMAL** with no link focused.

Run `bun run verify modes`. The command checks:

- **Focus.** Press `j`, `j`, then `k`. Focus moves to **GitHub**, **𝕏 dot com, the everything app™**, then **GitHub**.
- **Status line.** Double-click **NORMAL** and press Shift. The text stays selected. Focus a link, then click outside the menu. The line returns to `1:1`.
- **Keybinds focus.** Move past **Contact Me** to the **Keybinds** button with `j`. See [Keybinds help](keybinds.md) for the dialog checks in the same run.
- **Mode changes.** Enter **INSERT** with `i` and try Escape, `n`, and `jj` in separate rounds. Each round ends in **NORMAL**. Repeat in **VISUAL** with Escape and `jj`.
- **Broken pair.** Type `jgj` quickly in **INSERT**. The mode stays **INSERT**.
- **Focus in INSERT.** Tab to the **Keybinds** button and open the dialog with Enter. Close it, leave with `jj`, and press `k`. Focus moves from **Keybinds** to **Contact Me**.
- **Edit.** Type `go` and confirm **INSERT**. Press Backspace and type `op`. The **Projects** page opens and the mode returns to **NORMAL**.

## Gotchas

- Type `jj` as a pair. If the presses are 200 ms or more apart, or another key comes between them, they don't exit.
- Escape and `n` focus the currently focused item if there is one, otherwise the one you were on before the mode. `jj` leaves focus where it is.
- The final screenshot is the **Projects** page. Use the trace to see the earlier mode transitions.
