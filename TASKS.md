# Tasks

## v1 (`ui/`), built 2026-12-15 against UI-KIT-SPEC.md
- 1.2 (2026-12-25): compact buttons and icon buttons first, tips for icon buttons, and Freeman Market's desktop layouts as patterns: page heading, rows with actions that fold, two columns, words beside settings, stepper, steps, folds. New example `ui/examples/compact/`. `data-ui-buttons="roomy"` keeps the 1.1 sizes. Headless Chromium only: results in design/qa.md. Not checked: Firefox, Safari, real phones, screen readers.
- Who has a copy of v1 (2026-12-25, from a code search of APV's repositories): Noise Machine vendors `web/vendor/ui-kit/` (1.1 or older), Freeman Market borrowed a few classes into its own stylesheet, RayTube is being rebuilt on it. None follows this repository by itself, so none changes until it copies 1.2.
- 1.1 (2026-12-21): default look retuned to Ares; Glass and Material You looks; settings rows and choice menus; media, player, lyrics and app-shell patterns; patterns page and music app examples; PATTERNS.md. Headless Chromium: 147/147 v1 checks and 138/138 v2 checks. Not checked: Firefox, Safari, real phones, screen readers.
- Host Back now closes the active picker before its editor. The isolated host fixture covers draft retention and focus return.
- Selection focus now follows the visible toolbar. Chromium passed 147/147 plus the standalone reading list fixture. Focused Firefox and WebKit checks passed (design/qa.md).
- Bulk selection toolbar: long unbroken counts and action labels now wrap at large text; focused Chromium and Firefox checks recorded in design/qa.md. Full cross-browser/device verification remains open.

Done: design brief, research and decisions; tokens (light, dark, two densities, three text sizes, six accents); layered CSS bundled to `ui/dist/ui.css`; 13 ES modules; 38 icons; gallery with a state matrix; Tasks example flow (URL state, search, filters, bulk actions with confirm and undo, validation, server errors, edit conflicts, unsaved-changes guard, offline and stale states); Go package, bundler, static server and a server-rendered example that works without JavaScript; README, CHANGELOG, MIT licence, dependency inventory. Checks: 147 of 147 browser checks in headless Chromium, `go test ./...`, v0 suite 316 of 316. Evidence and gaps in `design/qa.md`.

Open:
0. Try 1.2's buttons, folding rows and tips on a real phone and in Firefox and Safari.
0. Look over the 1.1 default look and the Glass and Material looks on a real phone; pilot them in Ares or Raygent.
1. Verify in Firefox, Safari and WebKit, and Android WebView on a phone (touch, on-screen keyboard, safe areas, rotation, system back through `dismissTop()`).
2. Manual screen-reader pass (TalkBack, Orca or NVDA; VoiceOver when a Mac or iPhone is available).
3. APV to decide: keep the npm-based check harness in `tools/qa` (development only, never shipped), or replace it.
4. APV to decide: licence for `ui/` (MIT drafted with "Copyright (c) 2026 APV").
5. Pilot v1 in one real app (Tasks or Raygent), then write a v1 Sol adapter mapping Sol appearance onto the semantic tokens.
6. Remove v0 (`kit/`, `playbook/`, `demo/`, `tests/`) once no app uses it; APV's call.
7. Not built yet (decisions D12): combobox, multi-select, data grid, tree, timeline, carousel, charts, resizable panes, command palette, native Android and iOS hosts, service worker.

# v0

## Verified state (2026-12-13, desktop Chromium headless shell only)
Flat surfaces: buttons, chips, status and the Raygent dock use neutral fills; hairlines remain only on lists, menus and rails. Three separate tokens: `--ui-line` (passive dividers), `--ui-boundary` (input boundaries, 3:1) and `--ui-focus` (one ring; the composer shows its ring on the container, not on the textarea too). Accent only for primary actions, selection and focus. Accent presets (`kit/sol-accents.css`: indigo default, teal, plum, rust, forest, graphite) set `data-ui-accent` on the root; the demo has a picker and Reset in the More actions menu and stores only the preset name. `playbook/` is the pick-and-choose catalog (spacing, type, forms, lists, menus, dialogs, selection, states, accent, checklist) plus a non-Sol example app (`playbook/app/`, one optional kit helper).

Checks run: tests/ in Chromium, 316 checks, 316 passed, 0 failed (menus, dialogs, host dismiss, contrast light/dark for the default and all six presets, picker persistence and Reset, fit at 320/360/768/1440 in both themes, short composer and dock viewports). The out-of-repo Playwright harness (`run-final`, which also runs `run-playbook`) passed: no overflow at 320/360/768/1440 light/dark, 200% text and 2x zoom, Tab focus ring, Escape and host Back focus restoration, safe-area insets, Sol adapter, offline PWA reload and service-worker update (cache v5), bulk bar. Playbook: 24 page loads (12 pages at 320 and 1440) with no console errors and no horizontal overflow, 110 contrast checks (all presets both themes plus the app palette), keyboard behaviours of menu, dialog, selection, form, states, accent. Firefox: headless `--screenshot` exits without writing a file (earlier runs timed out); not verified. No real-device run.

## Product direction: design playbook first, optional UI code

- Make `AGENTS.md` the entry point for app-building agents. Give concrete guidance, a pick-and-choose catalog, minimal runnable examples, and a short review checklist. Tokens, CSS components, and behavior helpers are optional references, not a framework, mandatory dependencies, or requirements to use the Sol look.
- Show a standalone non-Sol example using guidance only and an app-specific custom component alongside one selectively reused kit pattern. Review hierarchy, mobile spacing, keyboard/focus, contrast, real content and responsive behavior. Local CSS and custom components are welcome; consistency and fit matter more than component reuse.
- For upcoming Sol app polish, adopt only patterns that solve a real issue. Do not force wholesale kit migration or couple an app to the demos.

## Open
1. Verify the Android APK WebView on a phone: portrait/landscape, real keyboard resizing with the docked artifact and composer, Back closes transient UI first (`dismiss()`, `dismissTransient()`), focus restoration, TalkBack/keyboard, resume, system font scale. Verify the installed PWA offline launch and update on the device. Desktop viewports only simulate this.
2. Next step: pilot in Raygent (Chat/Coder shell, message list, composer, artifact dock) and Tasks (selection bar, row/checkbox layout, filters). Replace duplicate styling before broadening scope. Preserve app data and permissions.
3. Add screenshot baselines in the repo (current ones live in ~/Documents/Codex/2026-12-13/chat-first/ui-kit/) and keep browser-only checks separate from device results. Get a working Firefox run (headless `--screenshot` writes nothing; try WebDriver BiDi); Firefox lacks `field-sizing`, so the composer will not auto-grow there. Move the out-of-repo `run-final`/`run-playbook` harness into the repo if APV agrees (it needs Playwright).
4. Consider selectively reusing useful patterns in Files, Calendar and Notes after the Raygent/Tasks pilot. Keep each established primary branch; no production deploy or release without approval.

## Sol appearance adapter for the post-QA polish pass

- [ ] Map shared UI tokens to Sol Home appearance and its live change notifications for
  integrated apps. Bundled Files, Notes, Tasks and Calendar follow the active Sol theme by
  default; standalone Sol apps can opt into the same supported adapter via Settings.
  Avoid hardcoded accents and second palette stores. Keep the general-purpose kit usable
  without Sol. Check custom accent, light/dark, focus and contrast on desktop and mobile
  against the paired-device acceptance in Sol's TASKS.md. Start only after workflow QA.

## Next visual pass: quieter surfaces and app-specific layouts

- Pilot real Raygent first. Map from the [official ChatGPT mobile guide](https://help.openai.com/en/articles/20001723-using-the-new-experience-in-the-chatgpt-mobile-app) and [Android screenshots](https://play.google.com/store/apps/details?id=com.openai.chatgpt): chat/thread and composer front and center; history/search/archive in a drawer on phone; attachments in one action menu; Coder gets its own workspace; Canvas docks on narrow screens and uses the side pane on desktop. Use the layout principles only, not OpenAI branding or platform-specific features. Before fixing the general shell, reproduce and fix the live 360px short viewport where Send and Close drop out of view with an artifact open and a two-line draft. Validate keyboard, Back, safe areas and draft retention in the APK separately from browser viewport simulation.
- Notes is document-first: plain list and readable editor, contextual formatting and voice controls. Files and Tasks use flat lists and reveal the single bulk bar only when an item is selected. Preserve existing workflows rather than making these apps look like chat. Migrate after the Raygent pilot is verified.
- Use [Deslop](https://github.com/kmaida/deslop-skills) as a review reference only. No package or skill install required; keep applications build-free and dependency-free.
