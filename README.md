# UI Kit

[Workspace visual review and reference sources](design/workspace/README.md) · [Before and after contact sheet](design/workspace/board.png)

**v1 lives in [`ui/`](ui/README.md):** tokens, layered CSS, ES modules, local icons, a gallery, a Tasks example flow and a Go adapter, with no third-party runtime code. Run `go run ./ui/cmd/uikit-serve` and open http://127.0.0.1:8080/ui/examples/ (gallery) or http://127.0.0.1:8080/ui/examples/flow/ (flow); `go run ./ui/adapters/go/example` serves the server-rendered example on http://127.0.0.1:8090/. Design record and QA evidence: [design/](design/qa.md). Everything below this paragraph describes v0, which is kept unchanged until the apps move over.

## v0

A general-purpose design playbook and optional component catalog for any app. Use the guidance alone, adapt the examples, or take just the CSS and vanilla JS you need. Custom components are welcome. The app owns its design, data and behavior; Sol is only an optional adapter. Raygent, Tasks, Files and Calendar are demos with mock data.

Serve locally with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/demo/. Open /tests/ to exercise the kit in a real browser. No npm or remote resources.

Use `data-menu="menu-id"` on a button and `role="menu"` on its hidden panel. Use buttons with `role="menuitem"` inside. Use `data-dialog="dialog-id"` on a trigger to open a native dialog; use a form with method="dialog" for actions that close it. Include explicit accessible names on triggers, menus and dialogs. Dark mode follows the device color scheme unless the root sets data-ui-theme to light or dark.

## Theme and Sol adapter
The kit ships its own neutral palette with one blue-indigo accent, shared `--ui-space-1..7` tokens and `--ui-*` color roles; it does not need Sol. To follow a Sol host instead, load Sol's tokens, then `kit/sol-ui.css`, then `kit/sol-adapter.css`, and set `data-ui-adapter="sol"` on the root. The adapter only maps Sol variables onto `--ui-*`; the host keeps `data-theme`.

## Pick what you need

Start with the [playbook catalog](playbook/index.html): one openable page per pattern (spacing, type, forms, lists, menus, dialogs, selection and bulk bar, states, accent) with use/avoid notes, what to copy and the checks, plus a [review checklist](playbook/checklist.html) and a [non-Sol example app](playbook/app/index.html) that uses its own CSS and one optional kit helper.

| Want | Start with |
| --- | --- |
| Instructions for an agent | [AGENTS.md](AGENTS.md) |
| Tiny copyable examples and checks | [Playbook](playbook/index.html) |
| Spacing, color roles, forms or layout examples | [Kit CSS](kit/sol-ui.css) and the [demo source](demo/index.html) |
| Menu, dialog, state, selection or adaptive panel behavior | [Optional vanilla JS helpers](kit/sol-ui.js) |
| Compatibility with an existing Sol app | [Optional Sol adapter](kit/sol-adapter.css) |

For an app-specific component, build it locally and apply the same checks for hierarchy, spacing, contrast, touch and focus. Using the entire kit is not an acceptance criterion.

## Accent customization
Three roles carry the accent: `--ui-accent` (primary actions, selection, focus ring, accent text), `--ui-on-accent` (text on an accent fill) and `--ui-soft` (selected-row and pressed fill). Each has a light and a dark value. Containers, borders and dividers stay neutral (`--ui-surface`, `--ui-fill`, `--ui-line`); `--ui-boundary` outlines inputs (3:1) and `--ui-focus` (default the accent) rings focus.

Override in CSS, or load `kit/sol-accents.css` for six vetted presets (`indigo` default, `teal`, `plum`, `rust`, `forest`, `graphite`) and a swatch picker (`.ui-swatches`/`.ui-swatch`). Set `data-ui-accent="teal"` on the root; presets switch with light/dark automatically. The demo's More actions menu has the picker and a Reset button; only the preset name is stored in localStorage. Custom colour: `:root{--ui-accent:#...;--ui-on-accent:#fff;--ui-soft:#...}` plus a dark twin under `:root[data-ui-theme="dark"]` and the `prefers-color-scheme:dark` block. Keep accent text at 4.5:1 on surface, bg, soft and fill, on-accent at 4.5:1 on accent, and accent at 3:1 as a ring. Unit tests check every preset in both themes. In a Sol host, `kit/sol-adapter.css` maps the roles from the host tint (and `--ui-focus`); do not load the presets there.

## Behaviour helpers (kit/sol-ui.js)
- `mountUI(root)` wires menus and dialogs and returns an unmount function. `unmount.dismiss()` closes an open menu or dialog and returns true, so a native host can route Back to it first and fall through on false.
- `setState(region, kind, message)` drives one persistent live region for empty, loading, error and offline states.
- `updateSelection(toolbar, count)` updates the bulk-action bar count and disables `[data-needs-selection]` actions at zero. Use one `.ui-selection` bar in place of the filters while selecting.
- `adaptivePanel(aside, sheet, content, {dock})` shows one detail view inline at 64rem and up and as a modal bottom sheet below that. `open(trigger, {dock:true})` instead puts it in a non-modal `.ui-dock` above a composer, so Send and Close stay reachable with the keyboard open. Escape, the close button and host Back restore focus to the trigger.

No third-party source is included. References: Salve CSS (visual patterns), data-slot and WAI-ARIA APG (interaction patterns).

## Mobile and platform defaults
The kit offers defaults for app gutters, card padding, spacing rhythm, wrap behavior, visible focus, minimum control size (48 CSS px; 40 for a fine pointer at 48rem and up), and safe-area insets. Use .ui-frame, .ui-card, .ui-stack, .ui-grid, .ui-bar, .ui-actions, .ui-field, .ui-list, and .ui-status when they fit; use app-local patterns when they work better. Use light/dark from the host; fallback follows device color scheme. Test 320, 360, 768 and desktop widths, both orientations on phone, 200% zoom, soft keyboard, and reduced motion.

- **PWA:** run the reference with /demo/?pwa on HTTPS or localhost. Only the demo's static resources are cached; no data requests, credentials or model traffic. In an embedded Sol app, don't enable the service worker or assume installability. The toolkit itself registers nothing.
- **Android APK WebView:** keep the host in charge of permissions, links, safe-area policy and Android Back. Use native modal dialogs and let the embedder dismiss transient UI before navigating. No bridge is called by the toolkit. Use external styles/scripts compatible with Sol CSP. Verify on a real APK before rollout; the demo is not native integration.
- **Raygent and Tasks first:** the mock chat/composer and task list exercise the same menu, dialog and spacing as Files and Calendar. They do not access models, projects, accounts or real tasks.
