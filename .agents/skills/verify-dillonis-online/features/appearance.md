# Layout and appearance

The portfolio follows the browser's light or dark color preference. Home, Links, Projects, and Keybinds fit narrow screens. The status line stays at the bottom while the Projects list scrolls.

## Sub-features

- `appearance-theme` follows the browser's color scheme.
- `appearance-pool` swims laps on Home, with a Pause button. It starts paused for visitors who ask for reduced motion.
- `appearance-width` fits Home, Links, Projects, and the Links Keybinds dialog at narrow and wide widths.
- `appearance-selection` keeps the last project inside the viewport and above the sticky status line after a jump.

## How to get to it (user POV)

- Open Home, Links or Projects with your system or browser set to light or dark. The site has no theme switch.
- Resize the browser. On Links, open **Keybinds**. On Projects, press Shift+G to jump to the last project.

## Driving it with Playwright

Preconditions: the project list still ends with **6666**. The run uses a fresh browser with reduced motion.

Run `bun run verify appearance`. The driver checks light and dark at 1280 × 800 and 320 × 650.

- **Pool.** Confirm that the swimmer holds still under reduced motion, moves after **Play**, and stops after **Pause**.
- **Home.** Check the background color, fonts, and horizontal fit.
- **Links and Keybinds.** Check the background color, the status line's bottom edge, and horizontal fit. Open **Keybinds**, check for horizontal overflow, and close it.
- **Projects.** Check the background color. Press Shift+G and confirm that **6666** is pressed and fits between the top of the viewport and the status line. Check for horizontal overflow.
- **Evidence.** Compare the `home-*.png`, `links-*.png`, `keybinds-*.png`, and `projects-*.png` files. The Projects screenshots show the selected last row.

## Gotchas

- Browser emulation checks two viewport sizes and color preferences. It does not cover real mobile browser chrome or animated scrolling.
- The driver measures the selected row's position. It does not compare pixels against a reference screenshot.
