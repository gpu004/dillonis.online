# dillonis.online verification map

Use this index to pick the browser journeys affected by a change. Run the setup in [verify-dillonis-online](../SKILL.md) first.

## Preconditions

- Use the Effect UI and Vite checkout. Start each journey in its own browser and Vite instance with `verify.cjs`.
- No account or test data setup is needed. The project journey expects the checked-in `openchaos`, `rope-man`, `1millionspheres`, and `6666` entries.
- Require `READY` before driving. If a precondition fails, report the failed step and the evidence path. Do not substitute a different path and call the original path verified.

## How to read proof

- Use `run.log` and `trace.zip` to match each action to its result. Use the screenshot and accessibility snapshot to confirm the last screen.
- Prefer link and button names. For project selection, read the button's pressed state rather than a CSS color.
- Outbound link proof ends at the attempted destination URL. Report live third-party responses and OS mail handling as unverified.

## Features

- [Portfolio navigation](navigation.md) covers the home menu, direct links, browser Back, and recovery from a missing page.
- [Vim keyboard modes](modes.md) covers focus, mode switches, and shortcut editing on home.
- [Browse projects](projects.md) covers row selection and opening a repository or demo.
- [Profile and contact links](profile-links.md) covers outbound menus, shortcuts, and the mail address.
- [Keybinds help](keybinds.md) covers opening and dismissing the keyboard reference on Home and Projects.
- [Layout and appearance](appearance.md) covers light and dark themes, narrow screens, and the sticky status line.
