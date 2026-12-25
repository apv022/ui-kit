# QA record: UI kit v1

## Dec 25: 1.2, compact buttons and page patterns

Buttons are compact by default, icon buttons get tips, and Freeman Market's desktop layouts are patterns with an example (`ui/examples/compact/`).

- Headless Chromium 158: `run.mjs` 147/147, `v2.mjs` 138/138, new `compact.mjs` 281/281, `workspace.mjs` at 320, 390, 768 and 1440. `go test ./...` passed.
- `compact.mjs` covers button sizes under a mouse and simulated touch, `roomy`, density, the tool shed's five views at 320, 390, 768, 1024, 1440 and 1920 in light and dark, Glass and Material at 390 and 1440, 200% text at 320, right to left, axe at 390 and 1440, folding rows by keyboard with focus kept through menus and dialogs, tips, the stepper, and the page without JavaScript.
- One expectation changed on purpose: the bulk bar's buttons are checked at 40 px with a mouse and 44 px on touch, where 1.1 asked for 44 everywhere.
- `data-ui-buttons="roomy"` was compared with 1.1 by measuring every button, toggle, segment, row, heading, setting and field in the Tasks, music and workspace examples at 1440 and 390: nothing moved. The tab bar's labels are the one difference (11 px, fixed).
- `workspace-visual.mjs` fails on this machine for 1.1 as well, because its fonts draw differently from the ones the baselines came from. The 1.1 and 1.2 renders made here are identical in 16 of 20 pictures. In the four of Connections, the back link is smaller. The baselines were left alone; run `--update` on the machine they came from.
- **Not checked:** a real phone or touch screen, Firefox, Safari, screen readers.

## Workspace visual comparison

[Contact sheet, original captures, reference images and inspection notes](workspace/README.md). Reviewed the 683e159 baseline and revised settings, app list, pins, menu and network states. A second pass moved the app mark inside its clickable label. The gallery and visual suites exercised the built CSS in Chromium 158.

- Bundle freshness and Go tests passed. Main browser suite passed 147/147 with the Go example and `--no-shots`. Media and patterns passed 138/138. The workspace gallery flow passed at 320, 390, 768 and 1440 CSS pixels.
- `node tools/qa/workspace-visual.mjs --update` followed by a clean comparison passed all 20 full-size PNGs. A preliminary byte comparison found two rounded edge pixels in one render and different thumbnail sampling on the board. Compare source pixels with a two-level channel tolerance and check board image decoding and layout separately.
- Dark synthetic fixtures, simulated touch and reduced motion only for these new visual baselines. Hardware, screen readers, other browser engines, signed-in products and consumer deployments remain outside this run.

## Apps and settings workspace

- The main Chromium suite with the Go example passed [147/147](qa-results.json) on rerun with `--no-shots`. The first complete run under concurrent screenshot load took 510 ms for the 2,000-row check against a 500 ms budget. The threshold is unchanged.
- Rebuilt the distribution with Go 1.25.5. Bundle freshness and `go test ./...` passed. The existing media and patterns suite passed 138/138 in headless Chromium. Reviewed sample screenshots including the phone settings screen.
- `node tools/qa/workspace.mjs http://127.0.0.1:8091` passed through the Go-served gallery link at 320, 390, 768 and 1440 CSS px. It loads the shipped bundle. Coverage includes pin/reload/unpin, duplicate and scoped permissions, keyboard selection, remove/cancel/focus recovery, larger text and horizontal overflow. At 320 it also checks axe, 48px hit areas, and 200% root type with a scrollable confirmation. The compact layout now releases icon space for labels at large type.
- Additional Chromium checks with 200% root type at 320×640, 640×320 and 1280×800 exposed a cramped confirmation body. The message and actions now share one scroll area. No horizontal overflow detected in the five tested views on repeat.
- These are synthetic fixtures. No app launch, real permissions, endpoint mutation, device safe-area, soft keyboard, browser zoom, screen reader, native Back, Firefox or Safari validation was performed on the new example.

## Dec 21: 1.1, Ares look, Glass and Material You, media and player patterns

The default look follows Ares; Glass and Material You looks, settings rows, choice menus and the media, player, lyrics and shell patterns are new, with a patterns page and a music app example.

- `go run ./ui/cmd/uikit-bundle -check` and `go test ./...` passed. Headless Chromium passed [147/147](qa-results.json) v1 checks with the rebuilt Go example. The first run after the restyle failed 3: a compact tab measured 34 px (badge padding), the 200% text page overflowed (a larger app bar title and long check-row labels), and host Back during the sheet animation missed its target. All three were fixed and the suite passed.
- `node tools/qa/v2.mjs` passed 138/138: the music app in Default, Glass and Material, light and dark, at 1440, 390 (touch) and 320 px. It checks overflow, console errors, rail, side panel, now bar and tab bar placement, that a choice menu opens on the current value and that picking updates the row, that the phone mini player sits above the tab bar and opens the player, that the sleep menu opens inside the player, and Escape. The patterns page is checked for overflow, console errors and that every example shows its source, at desktop and phone in all six look and scheme pairs. 288 screenshots were reviewed.
- Fixed from the screenshots: a status badge squeezing song titles (now `.ui-media-tag` in the subtitle), settings rows wrapping their value at 320 px, segmented labels cut off in inline groups, the Material mini player under the taller navigation bar, the Material seek slider overflowing the now bar, and light Material tool tiles on the dark player (the player now resolves Material roles in dark).
- Not checked: Firefox, Safari and WebKit, real phones (touch swipes, safe areas, keyboard), screen readers, and `backdrop-filter` performance on low-end Android.

## Dec 17: host Back in a task editor

At `a80140f`, WebKit at 320 and 1440 px left the list picker open and closed the underlying editor when the host called `uiDismissTop()`. With a draft it opened a discard prompt over the still-open picker instead. A shared picker mounted before the editor exposed the assumption that the last dialog in the document opened last. The fix uses the dialog containing focus and, after blur, the modal hit through its backdrop. Document order remains the fallback when neither identifies a dialog.

The [isolated shell](../tools/qa/host.html) uses the v1 bundle, direct module imports, a host tint and a simulated 20 px bottom inset under a self-only CSP. It requests larger text and compact density. The [shared check](../tools/qa/host.mjs) switches to dark appearance, checks sheet width and button sizes, opens the picker with and without edits, and calls Back with focus inside and after blur. It checks that the editor survives, focus returns to Choose list, Keep editing retains the draft, Discard restores the original trigger and only then does Back fall through.

- Go tests and vet passed. Chromium passed [147/147](qa-results.json) with the rebuilt Go example. The first run exposed two timeouts in the new checks. Waiting for the picker close event and old prompt removal before further actions resolved them. Twelve consecutive focused runs passed before the full rerun.
- Firefox ESR 153.5.1 passed the keyboard path at 500 and 1440 px via `firefox.mjs`.
- Linux WebKit 27.2 passed with simulated touch at 320 and 1440 px, including 44 px sheet buttons. A second pass served the fixture files through Playwright routes and fetched the actual bundled CSS, dialog and dismiss modules from the rebuilt Go example on loopback.
- With a separate 200% root font stylesheet (32 px computed), WebKit showed no horizontal overflow in the open dialogs or their bodies. axe-core reported no violations in the editor, picker and discard prompt at 320 dark and 1440 light. This was a text scaling check.
- The fixture models the host boundary. The Sol app pilot, physical Back gestures, Safari, WebView and assistive technology remain unverified.

## Dec 17: selection focus and standalone handoff

In Chromium, pressing Space on Select all hid the focused checkbox and dropped focus to the document. Clearing from the bulk bar also attempted to focus a still-hidden toolbar. The kit now shows the destination before moving focus. On the Tasks page, Space moves to Mark done, Tab reaches Cancel, and both Escape and activating Cancel return to Select all.

- Go 1.24.6 passed `go test ./...` and `go vet ./...`. Chromium passed 145/145 with the Go example running, including the 316 v0 checks. The new Tasks checks cover focus and 44 px bulk targets at 320 and 1440 px. The focused Firefox ESR 153.5.1 run passed at 500 and 1440 px.
- Run `cd tools/qa && npm ci && node handoff.mjs` to check the standalone reading list. It uses the bundled CSS and automatic loader under a self-only CSP. Chromium passed at 320, 1440 and 640 px (the last with 2× CSS zoom). Checks include simulated touch with compact requested, 44 px targets, Shift-click range, mixed selection, row focus, bulk focus and clearing.
- Separate Linux Playwright 1.66.0 WebKit 27.2 spot check with simulated coarse pointer at 320 dark, 1440 light and 640 dark with 2× CSS zoom. Ran the shared selection check on Tasks, tapped a row checkbox and Cancel, and checked gallery menu navigation and confirmation Escape with focus return. All passed. axe-core reported no violations on those three Tasks views after clearing. Playwright was local to the test machine.
- CSS zoom does not exercise the browser zoom controls. Full Firefox and WebKit suites, Safari, physical devices, screen readers and a consuming app pilot remain open.

## Dec 17: browser regressions

A long count and a compound action label overflowed the v1 selection bar in Firefox at 500 and 1440 px. After the fix, a focused Firefox check at both widths and Chromium at 320 px (simulated touch) and 1440 px found no toolbar overflow, retained focus, and measured a target at least 44 px tall with larger text. Go tests passed. The complete Chromium rerun passed 143/143, including the Go example. The focused Firefox gate now also exercises Enter, arrow navigation, Escape and focus restoration for menus and confirmation dialogs at both widths. Run it with `cd tools/qa && npm ci && FIREFOX=/path/to/firefox node firefox.mjs`. This is not a full Firefox suite, Safari check, or physical device test.

## Dec 15: original acceptance run

Run against `UI-KIT-SPEC.md` §15. See the [original screenshots](screenshots/).

**Conditions.** One cloud Linux machine (Intel Xeon 2.3 GHz, 4 cores, 15 GiB). Headless Chromium 158 from `@sparticuz/chromium`, driven by puppeteer-core 26.1.0, with axe-core 4.14.1. Pages served over loopback HTTP: the static kit by a small Node server in `tools/qa/lib.mjs`, the Go example by `go run ./ui/adapters/go/example`. Go 1.27.5. Nothing ran on a phone, a tablet, Firefox, Safari or WebKit, and no screen reader was used.

**Result.** 141 of 141 browser checks passed (`cd tools/qa && node run.mjs --example http://127.0.0.1:8090`). `go test ./...` and `go vet ./...` pass, including a check that `ui/dist/ui.css` matches the source. The existing v0 suite still passes 316 of 316.

## Gate by gate

| Gate | Status | Evidence |
| --- | --- | --- |
| 1. Research | Done | [brief.md](brief.md) (users, tasks, constraints), [research.md](research.md) (20 primary references, each with what was taken and what was rejected), [decisions.md](decisions.md). Nothing in them is invented user research; the brief says none exists yet. |
| 2. Visual | Done in Chromium | Gallery and flow at 320, 390, 768, 1024 and 1440 px, light and dark (20 screenshots), plus forced colours. Empty, no-results, long-title, 2,000-row and offline states exist in the flow and gallery. Compared by eye against the references in research.md; see "Visual review" below. |
| 3. Functional | Done in Chromium | 48 scripted checks of the Tasks flow: URL state, back and forward, refresh keeps state, search, filter tabs, open and close detail, create with validation and server errors, pending, failure and retry, edit conflict (use theirs, keep mine), unsaved-changes guard, bulk select with confirm and undo, optimistic update with rollback, offline banner and stale label, not found, settings. The Go example is tested with and without JavaScript, including CSRF, 422 error summaries and the edit conflict. Permission changes do not apply to these examples. |
| 4. Input | Partly done | Keyboard: 18 checks (menu button, dialog focus, trapping and return, unsaved-changes guard, manual-activation tabs), plus the error summary and popover Escape. Host back: `dismissTop()` closes the top layer before navigation. Mouse: clicks throughout. **Untested:** touch on real devices, screen readers (VoiceOver, TalkBack, NVDA, Orca), mobile on-screen keyboard, safe areas on notched phones, rotation, Android system back in a WebView host. |
| 5. Accessibility | Done for automated and scripted checks | axe-core: 14 page variants with zero violations (light, dark, compact with larger text, rust accent, RTL, flow with errors and offline, open dialogs). Contrast measured per theme and all 6 accents: lowest body text 5.92:1 light, 6.94:1 dark. Reflow: no horizontal scroll at 320 px and at 200% text. Forced colours keep borders and a 3 px focus outline. Fields, navigation and tabs measure 44 px comfortable and 32 px compact. Reduced motion sets durations to 0. All controls are at least 24 by 24 px. **Not done:** a manual screen-reader pass. |
| 6. Compatibility | Chromium suite; focused Firefox checks | Stated minimums: Chromium 123, Firefox 125, Safari 17.5 (README "Browser support"). Menus fall back to `hidden` without the Popover API. **Still open:** full Firefox coverage, Safari and WebKit, Android System WebView, iOS WKWebView. |
| 7. Performance | Done on this machine | `dist/ui.css` 8.8 KiB gzipped (budget 30). All JS 12.5 KiB gzipped (budget 40). Icon sprite 1.4 KiB (budget 12). First view of the flow 41.5 KiB gzipped across 29 files (budget 100). 2,000 rows build and lay out in 87 ms (budget 500). Slow network simulated at 3 s per request in the flow. **Untested:** low-end phones and real Tor latency. |
| 8. Security | Done | Zero runtime dependencies; dev-only tools listed with licences in the README. Pages run under `default-src 'self'` with no inline styles or scripts; modules use `textContent`, never `innerHTML`. A markup-injection check renders `<img onerror>` as text. No request leaves the origin during the checks. The Go example sets CSP, nosniff, Referrer-Policy and frame headers, uses a SameSite=Strict double-submit CSRF token, limits body size and binds to loopback by default. Preferences are the only thing kept in `localStorage`; nothing sensitive is stored. |
| 9. Maintainability | Done | 12 component CSS files, 3 token files and 13 JS modules, each small and single-purpose, with a documented API (ui/README.md). Three token layers. One deterministic bundle step (`go run ./ui/cmd/uikit-bundle`, checked by a Go test). No unused dependency. Migration from v0 documented. |
| 10. Completion | See below | What exists, what is only specified and what is open are listed here and in TASKS.md. |

## Visual review

Checked in the screenshots against the references in research.md (GOV.UK error patterns, Carbon themes and data table, Primer navigation, Android window size classes, Microsoft list-detail):

- Compact (320, 390): single column, bottom tab bar, list and detail as separate views with a back link, actions stack with the primary first, no truncated titles (long titles wrap).
- Medium (768): navigation moves to the top bar; list and detail still alternate.
- Expanded (1024, 1440): sidebar plus list and detail side by side, detail width capped for reading, back link hidden.
- Dark: same hierarchy; surfaces step up in lightness instead of using shadows.

Issues found and fixed during the review: empty status dots, an empty form row taking space, the back link showing on wide screens, a pending row failing contrast, the settings icon reading as a sun, stored preferences leaking between test pages, and compact density leaving fields at 42 px because of padding (now 32 px, with a check), and switches collapsing to checkbox size inside a check row (fixed, with a check).

## Implemented versus specified

**Built and checked:** tokens (light, dark, two densities, three text sizes, six accents), layout primitives and the three app shells, buttons, form controls with validation and error summary, menus, dialogs, sheets and confirm, tabs, disclosure, tab bar, alerts, status, progress, skeleton, empty state, toasts with undo, cards, badges, lists with selection and bulk actions, sortable table, preferences, 38 icons, the Tasks example flow and the Go adapter with a server-rendered example.

**Specified, not built** (decisions D12): combobox, multi-select, data grid, tree, timeline, carousel, charts, resizable split panes, command palette, scripted tooltips, Android and iOS host apps, service worker. The gallery's state matrix marks these.

## Known limits

- Static pages need an HTTP server; `file://` blocks ES modules and the external sprite.
- `data-ui-density="compact"` is ignored on touch screens on purpose (D6).
- The first-view figure is for the development build with `@import`; `dist/ui.css` is smaller.
- The browser checks need Node and npm (`tools/qa`); the kit itself does not.

## Open risks

Untested browsers and devices are the main risk: Safari's `<dialog>` and popover handling, Firefox's popover support below 125, and Android WebView text scaling could each change behaviour. A manual screen-reader pass is the next most valuable check.
