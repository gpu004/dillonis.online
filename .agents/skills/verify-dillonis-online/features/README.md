# dillonis.online verification map

Pick the journeys affected by a change. Each runs in a fresh browser context.

- [Portfolio navigation](navigation.md) covers the introduction on home, the Links menu, direct links, browser Back, and recovery from a missing page.
- [Vim keyboard modes](modes.md) covers focus, mode switches, and shortcut editing on Links.
- [Browse projects](projects.md) covers row selection and opening a repository or demo.
- [Profile and contact links](profile-links.md) covers outbound menus, shortcuts, and the mail address.
- [Keybinds help](keybinds.md) covers opening and dismissing the keyboard reference on Links and Projects.
- [Layout and appearance](appearance.md) covers light and dark themes, narrow screens, and the sticky status line.
- `bun run verify story` opens My story from Home, scrolls to New York, and checks that the map follows, in both themes and at both widths.
- `bun run verify blog` opens the Bear Blog from Home, then opens this site's unlinked `/blog` and reads every post and returns to the list.
- `bun run verify design` opens Design from Home and checks that the butterfly moves only while it plays and that every image loads at its listed size, in both themes and at both widths.
- `bun run verify analytics` covers PostHog page views, opened links, and the `/?me` opt-out with a dummy project. It does not check delivery to the real project.
