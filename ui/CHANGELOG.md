# Changelog

The kit follows semantic versioning. Public contracts are the `ui-` classes and `data-ui-*` attributes, the semantic `--ui-*` tokens, module exports and `ui:*` events, and the Go `ui` package. Primitive tokens (`--ui-p-*`) are internal and can change in any release.

## 1.2.0 (2026-12-25)

Compact buttons and icon buttons come first, and the page layouts that worked on Freeman Market's desktop pages are patterns anyone can copy. No class, attribute, module export or event was removed or renamed.

**What changes in an app that updates its copy.** Plain buttons get smaller: 40 px high instead of 44, 14 px type instead of 16, tighter sides, and as wide as their words even inside a grid. Under a finger they stay 44 px, and `sm` grows from 32 to 44 there. Icon toggles and segmented controls follow the button height. Icon buttons get a name on hover and on keyboard focus where `auto.js` is loaded. To keep the 1.1 sizes, put `data-ui-buttons="roomy"` on `<html>`; checked against 1.1 on the Tasks, music and workspace examples, nothing moves with it. Apps vendor the kit, so none changes until it copies this version.

- Button sizes: `sm` (32 px), the default (40), `md` (a field's height, 44) and `lg` (52). `data-block="phone"` is full width on phones only. `data-collapse` with a `.ui-button-label` drops the word on phones and in containers under 30rem, and keeps it as the name.
- Tokens: `--ui-button-h`, `--ui-button-h-sm`, `--ui-button-pad`, `--ui-button-pad-sm`, `--ui-button-font`, `--ui-button-w`.
- `tip.js`: tooltips for icon buttons, from their `aria-label`. `data-ui-tip` changes or turns off a tip.
- Page patterns in `css/page.css`: `.ui-page-head`, `.ui-row-actions` and `.ui-row-thumb` in list rows, `.ui-split` (`data-split="even|about"`, `data-sticky`), `.ui-stepper`, `.ui-steps`, `.ui-fold`, `.ui-container[data-width="wide|narrow"][data-flush]`.
- `fold.js`: a list whose row actions fold behind one More button when they stop fitting (`data-ui-fold`, or `"always"`), and `stepper.js`.
- `menu.js` wires menus that were added after it started. `dialog.js` returns focus to More when a folded action opened the dialog.
- Fixed: icon buttons with `data-size` were ovals; the tab bar's labels were 16 px instead of the 11 px its look sets, and wrapped on small phones; the button in a `.ui-input-group` could wrap.
- Fields in a `.ui-toolbar` match the height of the buttons beside them.
- Examples: `examples/compact/` (a tool shed: a list, a long list, a form, one loan, settings) and seven new sections on the patterns page. `tools/qa/compact.mjs` checks them (281 checks).

### Since 1.1.0, from the workspace pass

- Workspace frame, app directory and `inventory.js`; see [WORKSPACE.md](WORKSPACE.md).

## 1.1.0 (2026-12-21)

The default look now follows Ares, APV's music app, and the kit gains media, player and settings patterns drawn from Ares and SimpMusic, plus Glass and Material You looks. Class names, attributes, module exports and events from 1.0 are unchanged; pages look different without code changes.

- Default look retuned: darker ink and softer greys, pill buttons that shrink a little when pressed, borderless cards, filled fields, iOS-proportion switches, sliders with a filled track, glass app bar and tab bar, a sheet grabber, heavier type (`.ui-display`, `.ui-eyebrow`, `.ui-lede`).
- `data-ui-look="glass"` (translucent, blurred surfaces over an art-coloured backdrop) and `data-ui-look="material"` (Material You roles, state layers, M3 switch, slider, chips, segmented buttons and navigation bar). The prefs module and `prefs-boot.js` store the look like theme and accent.
- Settings rows: `.ui-settings`, `.ui-settings-group`, `.ui-setting` with icon tiles, descriptions, values with chevrons, sliders, danger rows and swatches. New `choice.js` (`choose`, `bindChoice`, `[data-ui-choice]`): a menu next to the row that becomes a bottom sheet on phones.
- Inputs: button variants `tonal`, `outline`, `contrast`, `data-size="lg"`, `.ui-fab`, large pill search, `.ui-chips` and `.ui-segmented` with `segmented.js`, `range.js` for the filled slider track.
- Media: `.ui-art`, tiles, shelves, scrollers, quick picks, mood buttons, media rows with tags and a playing state, `.ui-hero` and `.ui-cover-header`.
- Player: transport row, toggles, tool tiles, a now bar that becomes a floating art-coloured mini player on phones, a full-screen `dialog.ui-player`, synced lyrics (`lyrics.js`), swipe gestures (`swipe.js`), colour from artwork and Material You palettes from any colour (`art.js`).
- App shell: side rail, top bar on phones, main area, side panel for the queue or lyrics, fixed tab bar.
- 22 new icons (60 in all), new tokens listed in the README.
- Examples: `examples/patterns/` shows every new pattern with its HTML and JavaScript; `examples/media/` is a full music app built from them. `PATTERNS.md` has the recipes as text. The gallery has a Look control.
- Checks: `tools/qa/v2.mjs` covers the music app and patterns page in three looks, light and dark, at desktop, phone and 320 px (138 checks).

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
