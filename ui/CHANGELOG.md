# Changelog

The kit follows semantic versioning. Public contracts are the `ui-` classes and `data-ui-*` attributes, the semantic `--ui-*` tokens, module exports and `ui:*` events, and the Go `ui` package. Primitive tokens (`--ui-p-*`) are internal and can change in any release.

## Unreleased

- Host Back dismisses the active modal before its editor even when the picker comes first in the document.

- Keep keyboard focus when Select all swaps the toolbar for bulk actions and when Cancel or Escape clears the selection.

## 1.0.0 (2026-12-15)

First release of v1, built against `UI-KIT-SPEC.md` 1.0. v0 (`kit/`) is unchanged.

- Tokens in three layers with light and dark themes, comfortable and compact density, three text sizes and six accent presets.
- CSS in cascade layers under `.ui`, one bundled file at `dist/ui.css` (8.8 KiB gzipped).
- Components: layout shells (sidebar, list and detail), buttons, form controls with validation and an error summary, menus, dialogs, sheets and confirm, tabs, tab bar, alerts, status, progress, skeleton, empty state, toasts with undo, cards, badges, lists with selection and bulk actions, sortable table, preferences.
- 13 ES modules with `init()`/`destroy()` and documented events; 38 local SVG icons.
- Gallery of every component and state, and a Tasks example flow covering errors, conflicts, offline and undo.
- Go package that embeds the kit, a bundler, a static server and a server-rendered example that works without JavaScript.
- Browser acceptance checks in `tools/qa` (development only).

### Compatibility

| | Minimum | Verified |
| --- | --- | --- |
| Chromium, Chrome, Edge, Android WebView | 123 | Headless Chromium 158 |
| Firefox | 125 | No |
| Safari, iOS WKWebView | 17.5 | No |
| Go (adapter) | 1.22 | 1.27.5 |
