# UI kit v1

Semantic HTML patterns, layered CSS, small ES modules and local icons for APV's apps (RayChat, RayPass, Raygent, Tasks, Notes, Files, Calendar, Ritbox). No framework, no package manager, no CDN, no third-party runtime code. Version 1.0.0, MIT ([LICENSE](LICENSE)), changes in [CHANGELOG.md](CHANGELOG.md).

- **See it:** `go run ./ui/cmd/uikit-serve` from the repository root, then open http://127.0.0.1:8080/ui/examples/ (gallery) and http://127.0.0.1:8080/ui/examples/flow/ (Tasks flow). Any static server works; `file://` does not, because browsers block ES modules and external SVG sprites there.
- **Server-rendered example:** `go run ./ui/adapters/go/example`, then http://127.0.0.1:8090/. It works with JavaScript off.
- **Design record:** [design/brief.md](../design/brief.md), [research](../design/research.md), [decisions](../design/decisions.md), [QA evidence](../design/qa.md).

## Use it in a page

```html
<html lang="en" class="ui" data-ui-icons="/ui/icons/sprite.svg">
<head>
  <script src="/ui/js/prefs-boot.js"></script>            <!-- optional: applies stored theme/density before paint -->
  <link rel="stylesheet" href="/ui/dist/ui.css">           <!-- one file; ui/ui.css is the same rules split for development -->
  <script type="module" src="/ui/js/auto.js"></script>     <!-- optional: loads only the modules the page uses -->
</head>
```

Everything is scoped under `.ui` with a `ui-` prefix and lives in cascade layers (`ui.reset, ui.tokens, ui.base, ui.layout, ui.components, ui.utilities, ui.overrides`), so the host's own unlayered CSS always wins. Put `class="ui"` on `<html>` for a whole app, or on one container to use the kit inside an existing page.

Copy `ui/` into a project at a pinned revision, or serve it from Go:

```go
import "github.com/apv022/ui-kit/ui"
mux.Handle("GET /ui/", http.StripPrefix("/ui/", ui.Handler())) // embedded, nosniff, GET/HEAD only
```

Pages run under a strict CSP: `default-src 'self'` with no `unsafe-inline`. Modules set text with `textContent` and never use `innerHTML`, `eval` or inline handlers.

## Appearance

Set on `<html>` (the prefs module and `prefs-boot.js` do this from storage):

| Attribute | Values | Effect |
| --- | --- | --- |
| `data-ui-theme` | absent (follow device), `light`, `dark` | Colour scheme via `light-dark()` |
| `data-ui-density` | `comfortable` (44 px controls), `compact` (32 px) | Compact is ignored on touch screens (`pointer: coarse`) |
| `data-ui-text` | `default`, `large` (112.5%), `larger` (125%) | In-app text size; browser zoom still works |
| `data-ui-accent` | `indigo`, `teal`, `plum`, `rust`, `forest`, `graphite` | Vetted presets, 4.5:1 text contrast in both themes |
| `data-ui-insets` | `host` | Use the host's safe-area values instead of `env()` (WebView hosts that set `--ui-inset-*`) |
| `dir` | `ltr`, `rtl` | Logical properties throughout; direction icons use `data-ui-flip` |

Tokens come in three layers: primitives (`--ui-p-*`, raw values, do not use in apps), semantic roles (`--ui-bg`, `--ui-surface`, `--ui-text`, `--ui-muted`, `--ui-border`, `--ui-boundary`, `--ui-accent`, `--ui-on-accent`, `--ui-accent-soft`, `--ui-danger`, `--ui-success`, `--ui-warning`, `--ui-focus`, `--ui-selected`, spacing, radii, durations) and a few component tokens (`--ui-button-*`, `--ui-field-*`). Override semantic roles to theme an app; keep text at 4.5:1 and control edges and focus at 3:1.

## Components

| Family | Classes and hooks | Behaviour module |
| --- | --- | --- |
| Layout | `.ui-page`, `.ui-container`, `.ui-main`, `.ui-stack[data-gap]`, `.ui-cluster[data-justify]`, `.ui-grid`, `.ui-measure`, `.ui-sidebar-layout > .ui-sidebar`, `.ui-listdetail > .ui-list-pane + .ui-detail` (`data-ui-view="detail"` on compact, `[data-ui-back]` link), `.ui-form` + `.ui-form-row` | — |
| Actions | `.ui-button` with `data-variant="primary|danger|quiet"`, `data-tone="danger"`, `data-size="sm"`, `data-block`, `aria-pressed`, `aria-busy`, `aria-disabled`; `.ui-icon-button`, `.ui-button-group`, `.ui-actions[data-align][data-stack-compact]` | — |
| Forms | `.ui-field`, `.ui-label`, `.ui-optional`, `.ui-hint`, `.ui-field-error`, `.ui-input`, `.ui-textarea`, `.ui-select`, `.ui-input-group`, `.ui-check`, `.ui-switch` (`role="switch"` checkbox), `.ui-range`, `.ui-fieldset`, `.ui-error-summary` | `form.js` |
| Navigation | `.ui-skip`, `.ui-appbar`, `.ui-nav` (`aria-current`), `.ui-tablist` (`data-ui-tabs`), `.ui-tablinks`, `.ui-breadcrumb`, `.ui-pagination`, `.ui-tabbar` (bottom, compact only), `.ui-disclosure` | `tabs.js` |
| Overlays | `dialog.ui-dialog` (`data-ui-sheet`, `data-ui-guard`, `data-ui-light-dismiss`), `.ui-menu[popover][role=menu]` with `data-ui-menu` trigger, `.ui-popover`, `.ui-tooltip` (CSS only) | `dialog.js`, `menu.js`, `dismiss.js` |
| Feedback | `.ui-alert[data-tone]`, `.ui-status[data-tone]`, `progress.ui-progress`, `.ui-spinner`, `.ui-skeleton`, `.ui-empty`, toasts | `toast.js`, `live.js` |
| Content | `.ui-card`, `.ui-section`, `.ui-badge`, `.ui-avatar`, `.ui-divider`, `.ui-kbd`, `.ui-code`, `.ui-meta`, `.ui-dl` | — |
| Collections | `.ui-list` + `.ui-row` (`.ui-row-link`, `.ui-row-select`, `.ui-row-main`, `.ui-row-title`, `.ui-row-meta`, `.ui-row-end`), `.ui-toolbar`, `.ui-bulkbar`, `.ui-search`, `.ui-table-wrap` + `.ui-table` (`data-ui-sortable`) | `selection.js`, `sort.js` |
| Preferences | `[data-ui-pref="theme|density|text|accent"]` on a `<select>` or radio `<fieldset>` | `prefs.js`, `prefs-boot.js` |

The [gallery](examples/index.html) shows every component and state and has a state matrix that marks what is not built.

## Modules

Each module exports `init(root = document)` that returns `destroy()`; nothing runs on import except `auto.js` and `prefs-boot.js`. Import only what a page needs, or load `auto.js`.

| Module | Exports | Events (bubble) |
| --- | --- | --- |
| `menu.js` | `init` | `ui:select` {value, item, trigger, checked}, `ui:menu-open`, `ui:menu-close` |
| `dialog.js` | `init`, `open(dialog, opener)`, `requestClose(dialog, value)`, `confirm({title, body, confirmLabel, cancelLabel, tone})` → Promise<boolean> | `ui:dialog-open`, `ui:dialog-close` |
| `tabs.js` | `init` (`data-ui-activation="auto"` for automatic activation) | `ui:tab-change` |
| `form.js` | `init`, `validate(form)`, `showErrors(form, errors)`, `clearErrors(form)`, `setPending(form, pending, submitter)` | `ui:submit` {formData, submitter} (forms with `data-ui-async`), `ui:invalid` {errors} |
| `selection.js` | `init`, `refresh(scope)` | `ui:selection-change` {count, values} |
| `sort.js` | `init`, `sortBody(table, column, direction)` | `ui:sort` (cancelable, for server-side sorting) |
| `toast.js` | `init`, `toast(message, {tone, action: {label, onAction}, timeout})` → {element, dismiss} | — |
| `prefs.js` | `init`, `load`, `apply`, `save`, `reset`, `KEY`, `OPTIONS` | `ui:prefs-change` |
| `live.js` | `announce(text, {politeness})`, `prepare()` | — |
| `dismiss.js` | `dismissTop()` → boolean: closes the top menu, popover or dialog | — |
| `icon.js` | `icon(name)` → decorative `<svg>` | — |

Validation messages come from `data-ui-msg-value-missing`, `-type-mismatch`, `-too-short`, `-too-long`, `-pattern-mismatch`, `-range-underflow`, `-range-overflow`, `-step-mismatch` and `-bad-input` on the control. Server errors use the same markup: render `.ui-error-summary` (with `autofocus`) and give each field's message the id `{field id}-error`.

## Keyboard

| Component | Keys |
| --- | --- |
| Menu button | Enter, Space or Down opens on the first item; Up opens on the last; Up/Down move and wrap; Home/End, Page Up/Down; a letter jumps to a matching item; Enter or Space activates; Escape closes and returns focus; Tab closes |
| Dialog and sheet | Focus moves in (to `[autofocus]` if present); Tab stays inside; Escape closes (asks first when `data-ui-guard` and edited); focus returns to the opener, or to the menu trigger for items opened from a menu |
| Confirm | Destructive confirms start on Cancel |
| Tabs | Left/Right (Up/Down when vertical) move; Enter or Space shows the panel (manual activation); Home/End; RTL-aware |
| Error summary | Takes focus on submit; each link focuses its field |
| Selection | Shift+click selects a range; Escape clears |
| Toast | Plain toasts leave after 6 s and pause on hover or focus; toasts with an action or an error stay until dismissed |

For Android and iOS hosts, route the system Back gesture to `dismissTop()` first and navigate only when it returns false. The examples expose it as `window.uiDismissTop`.

## Browser support

Baseline 2024: Chromium 123+, Firefox 125+ (popover), Safari 17.5+ (`light-dark()`). The kit uses native `<dialog>`, the Popover API, `:has()`, container queries, cascade layers and `light-dark()`. Without the Popover API, menus fall back to `hidden` toggling. Verified in headless Chromium only; see [design/qa.md](../design/qa.md) for what is untested (Firefox, Safari and WebKit, real phones, screen readers).

## Build, test and check

| Task | Command (repository root) |
| --- | --- |
| Rebuild `ui/dist/ui.css` after editing CSS | `go run ./ui/cmd/uikit-bundle` (`-check` to verify) |
| Go tests (embed, handler, bundle current, example server) | `go test ./...` |
| Browser acceptance checks (development only) | `cd tools/qa && npm ci && node run.mjs --example http://127.0.0.1:8090` |

## Dependency inventory

| Component | Kind | Shipped | License | Notes |
| --- | --- | --- | --- | --- |
| Kit CSS, JS, icons, Go package | Own code | Yes | MIT | No third-party runtime code; system fonts only |
| Go standard library | Platform | Yes (Go adapter) | BSD-3-Clause | `embed`, `net/http`, `html/template` |
| puppeteer-core 26.1.0 | Dev tool | No | Apache-2.0 | `tools/qa` only, pinned in `package-lock.json` |
| @sparticuz/chromium 158.0.1 | Dev tool | No | MIT | Headless Chromium for `tools/qa` |
| axe-core 4.14.1 | Dev tool | No | MPL-2.0 | Accessibility scan in `tools/qa` |

## Migrating from v0 (`kit/`)

v0 (`kit/sol-ui.css`, `kit/sol-ui.js`, `playbook/`, `demo/`) is unchanged and still works. To move a page: swap `kit/sol-ui.css` for `ui/dist/ui.css`, add `ui/css/compat-v0.css` if your own CSS reads v0 tokens (`--ui-ink`, `--ui-line`, `--ui-fill`, `--ui-soft`, `--ui-space-1..7`), replace `data-menu`/`data-dialog` with `data-ui-menu`/`data-ui-dialog`, and replace `mountUI()` with the module `init()` functions (or `auto.js`). `unmount.dismiss()` becomes `dismissTop()`. The Sol adapter (`kit/sol-adapter.css`) still targets v0 roles; a v1 adapter is open in TASKS.md.

## Not built

Combobox, multi-select, data grid, tree, timeline, carousel, charts, split-pane resizing, command palette, JavaScript tooltips, native Android and iOS hosts, and a service worker. See [decisions D12](../design/decisions.md).
