# Browse projects

Visitors can select a project and open its repository or demo. The list also supports Vim-style movement.

## Sub-features

- `projects-select` changes the selected row by click or with `j` and `k`.
- `projects-jump` selects the first or last row with `gg` or uppercase `G`.
- `projects-open` opens a default link with Enter or `o`. Enter uses the focused project button if one has focus.
- `projects-links` opens a repository or demo by its link.

## How to get to it (user POV)

- Open `/projects` or use any [portfolio navigation](navigation.md) entry point.
- Click a project row or move selection with `j` and `k`. Press `gg` to jump to the first row or Shift+G to jump to the last.
- Press `o` to open the selected project's default link. Press Enter on a focused project button to open that project's default link. Without a focused project button or link, Enter uses the selection. Click a named **GitHub** or **Demo** link to open that destination.

## Driving it with Playwright

Preconditions: the project list contains `openchaos`, `rope-man`, `1millionspheres` with **GitHub** and **Demo** links, and `6666`.

Run `bun run verify projects`. The command checks:

- **Initial selection and movement.** Open `/projects`. The **openchaos** button is pressed. Press `j`, then `k`, and check that selection goes to **rope-man** and back.
- **Default link.** Press Enter and `o` in separate actions with **openchaos** selected. Each opens a new tab for `https://github.com/gpu004/openchaos`. Tab to **rope-man** without changing the selection. Enter now opens `https://github.com/gpu004/rope-man`, and **openchaos** stays selected.
- **Click and jump.** Click the **1millionspheres** button. It becomes pressed. Type `gg`. Selection returns to **openchaos**. After the direct link checks, press Shift+G and confirm **6666** is pressed. Type `gxg` and confirm that the selection stays there.
- **Direct links.** Click **GitHub** and **Demo** in the **1millionspheres** row. Check the corresponding `POPUP` URLs in the log.
- **Keybinds and return.** Open **Keybinds** with `?` or the status-line button. Project shortcuts do not change selection while the dialog is open. After closing it, press Ctrl+o to return home.

## Gotchas

- Focus and selection are different. Enter follows a focused link normally. The first Enter check starts with neither a button nor a link focused.
- Press `gg` as a pair less than 500 ms apart, with no other key between. After the run returns home, use the trace to inspect **6666**'s pressed state.
- Several rows have a **GitHub** link. Scope the click to the intended row.
- If a required project or link is missing, report that failure. A different project does not prove the requested journey.
- Popup proof does not report whether GitHub or the demo is online.
