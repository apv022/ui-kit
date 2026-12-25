# Decisions: UI kit v1

## D1. Visual direction

Three directions were compared against the brief's tasks.

| Direction | Task efficiency | Hierarchy | Mobile | Accessibility | Fit with Sol apps | Cost |
|---|---|---|---|---|---|---|
| **A. Quiet utility** (chosen): neutral surfaces, one accent, hairline-separated lists, flat controls, system type, comfortable by default with a compact setting | High; rows scan fast and density is adjustable | Clear: one accent marks the primary action and selection | Good; full-width lists and focused detail screens | Strong contrast margins (all text ≥ 5:1) | Matches v0 and APV's "quieter surfaces" request | Low |
| B. Dense operational: Carbon-like 32 px rows, toolbars everywhere, data-grid first | Highest on desktop | Busy; many equal-weight controls | Poor on phones without a second layout | Small targets risk 2.5.8 on touch | Suits Ritbox history only | Medium |
| C. Spacious consumer: large cards, big type, generous whitespace | Low for collections (Bitwarden complaint, research #19) | Strong but repetitive | Good | Good | Wrong for daily tools | Low |

A wins. B survives as the compact density and the table component; C's large type survives only as the font-scale setting.

## D2. Keep v0, add v1 beside it

`kit/`, `playbook/` and `demo/` keep working unchanged (spec §0.1: preserve working behaviour). v1 lives in `ui/` with the §3 layout. v1 renames some roles (`--ui-ink` → `--ui-text`, `--ui-line` → `--ui-border`, `--ui-fill` → `--ui-surface-2`, `--ui-soft` → `--ui-accent-soft`); `ui/css/compat-v0.css` maps the old names so v0 markup can load v1 tokens during migration. v0 is deprecated, not deleted; removal is APV's call after the Raygent and Tasks pilots.

## D3. Tokens: CSS custom properties are canonical

One source: `ui/tokens/*.css`. No JSON copy until a native adapter needs one (YAGNI; a second source drifts). Three layers: `primitives.css` (raw palette, scale steps), `semantic.css` (roles for light/dark via `light-dark()`, density, font scale), `components.css` (only aliases a component needs to be themed separately).

`light-dark()` sets the baseline: Chromium 123, Firefox 120, Safari 17.5. In older engines semantic colours are invalid and fall back to system colours; that is acceptable for personal apps whose WebView updates with Chrome.

## D4. CSS layers and scoping

All kit CSS is in `@layer ui.reset, ui.tokens, ui.base, ui.layout, ui.components, ui.utilities, ui.overrides`. A host's unlayered CSS always wins without `!important`. Element styles only apply inside `.ui` (via `:where(.ui)`, zero specificity), so embedding the kit does not restyle a host page. Classes use the `ui-` prefix; state uses ARIA or `data-ui-*` attributes, not modifier classes, so the accessible state and the visual state cannot diverge.

## D5. Native first

Buttons, links, inputs, checkboxes, radios, selects, `<details>`, `<dialog>`, `<progress>` and the Popover API are used directly. Custom JS exists only for: menu button keyboard model, tabs, dialog opener bookkeeping and confirmation, form error summary, toasts, list selection with bulk bar, table sort, and appearance preferences. Each is an independent ES module exporting `init(root)` that returns a `destroy()` function. `ui/js/auto.js` lazy-imports only the modules whose `data-ui` hooks exist on the page.

## D6. Density and targets

Comfortable controls are 44 px; compact are 32 px. Compact is ignored when the primary pointer is coarse, so touch users always get 44 px (spec §7; WCAG 2.5.8 floor is 24 px). Font scale (`data-ui-text="large"`, 1.125×; `"larger"`, 1.25×) is separate from density and from the browser's own text size, which the kit never overrides.

## D7. Breakpoints

Content-derived, aligned to Android size classes (research #14): one column below 600 px, two-column forms from 600 px, list/detail two panes from 840 px, wider gutters from 1200 px. Components use container queries where their own width matters (field rows, bulk bar).

## D8. Icons

Original 24 px stroke icons, drawn for this kit (MIT, `ui/LICENSE`), in one sprite `ui/icons/sprite.svg` (1.4 KiB gzipped, so no single-file copies). Used with `<svg><use href="…/sprite.svg#name">`; decorative icons get `aria-hidden="true"`. No icon font, no remote icons. Limitation: Chromium blocks external `<use>` and ES modules on `file://`, so the gallery is served over HTTP (any static server, or `go run ./ui/cmd/uikit-serve`).

## D9. Feedback

- Field errors: inline plus summary (GOV.UK mechanics, research #1–2); input is never cleared.
- Toasts: `role=status` for success and info, persist until dismissed when they carry an action (Undo) or an error; errors about a form go inline, never toast-only.
- Long operations show an indeterminate state until measured progress exists; no fake percentages.
- Stale and offline states are banners in the region they affect, not app-wide blockers.

## D10. Security posture

Modules insert text with `textContent` only; no `innerHTML`, `eval`, inline handlers or inline `style` attributes, so pages run under `default-src 'self'` with no `unsafe-inline`. Preferences store only the theme, density, text size and accent names. The Go adapter sets CSP, `X-Content-Type-Options`, `Referrer-Policy`, binds loopback by default and validates CSRF on POST.

## D11. Dev tooling

The shipped kit needs nothing. Repeatable QA (screenshots, axe scan, keyboard scripts, size budgets) lives in `tools/qa/` and uses Node with three pinned dev packages (puppeteer-core, @sparticuz/chromium, axe-core). It is never loaded by the kit. TASKS.md had asked to move a Playwright harness in only if APV agrees; this harness replaces it and is flagged for APV's decision in TASKS.md.

## D11b. Choices made while building

- Menus focus the first item on open (APG). A menu made only of radio items acts as a picker and opens on the checked item.
- Enter or Space on a menu item fires a real click, so link items navigate and dialog-opening items open their dialog through one code path.
- `<a href="#id" data-ui-close>` inside a dialog closes it and moves focus to `#id` instead of the opener (used by the compact navigation sheet).
- Compact-width action rows stack in source order (primary first), not reversed, so visual and focus order match.
- Hiding rules that must beat component display values (`[data-ui-back]`, compact-only items) live in the utilities layer, because a later layer wins regardless of selector weight.
- Server-rendered error summaries use `autofocus`, so focus moves to them with JavaScript off.
- Production CSS is one file, `ui/dist/ui.css`, built by `go run ./ui/cmd/uikit-bundle` (Go standard library only). A Go test fails if it is out of date.

## D12. Deferred (specified, not built)

Combobox and multi-select, data grid with cell navigation, tree, timeline, carousel, charts, split-pane resize handle, command palette, native Android and iOS hosts, PWA service worker. Each needs a real app need first (spec §6: the catalog is a roadmap).

## D13. Compact buttons first (1.2)

APV, 2026-12-25, after Freeman Market's desktop pages: "Edit ui kit so that it prioritizes compact buttons like u just made and icon buttons and all the UI UX stuff u learned from freeman".

- The default changed rather than adding a "compact" size, because agents copy the plain `.ui-button`. 40 px high with 14 px type and 15 px sides is what Freeman's rows use. Fields stay at 44 px; `data-size="md"` matches them.
- Touch keeps 44 px for every size, `sm` too. Under a finger only the type and the sides are compact.
- `inline-size:fit-content` keeps a button as wide as its words in a grid or a stretched column, where 1.1 buttons grew.
- `data-ui-buttons="roomy"` restores 1.1. Tokens and not new classes, so one attribute covers an app.
- Columns wrap by flex basis instead of a window width, so a split works in a side panel. Freeman used a 1100 px media query because its sidebar is fixed; the kit can't know the shell.
- Rows fold all together, measured by the browser's own wrapping, because rows of different shapes in one list are hard to scan.
- Actions are written once. The menu clicks the real button, so an app has one listener per action. A hidden second copy of each button drifts.
- Tips come from `aria-label`, are `aria-hidden`, and never appear on touch. An icon whose meaning isn't obvious must keep its word.
