# QA record: UI kit v1

## Dec 17: browser regressions

A long count and a compound action label overflowed the v1 selection bar in Firefox at 500 and 1440 px. After the fix, a focused Firefox check at both widths and Chromium at 320 px (simulated touch) and 1440 px found no toolbar overflow, retained focus, and measured a target at least 44 px tall with larger text. Go tests passed. The complete Chromium rerun passed 143/143, including the Go example. The focused Firefox gate now also exercises Enter, arrow navigation, Escape and focus restoration for menus and confirmation dialogs at both widths. Run it with `cd tools/qa && npm ci && FIREFOX=/path/to/firefox node firefox.mjs`. This is not a full Firefox suite, Safari check, or physical device test.

Run on 2026-12-15 against `UI-KIT-SPEC.md` §15. The raw results are in [qa-results.json](qa-results.json) and the screenshots in [screenshots/](screenshots/).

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
