# Sol UI
A standalone, dependency-free starter for a consistent Sol interface. Import kit/sol-ui.css and kit/sol-ui.js; the app stays responsible for data and app-specific layout. The included Files and Calendar screens use mock data only.

Serve locally with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/demo/. Open /tests/ to exercise the kit in a real browser. No npm or remote resources.

Use `data-menu="menu-id"` on a button and `role="menu"` on its hidden panel. Use buttons with `role="menuitem"` inside. Use `data-dialog="dialog-id"` on a trigger to open a native dialog; use a form with method="dialog" for actions that close it. Include explicit accessible names on triggers, menus and dialogs. Import the kit where the host exposes the Sol theme variables; the starter has fallbacks. Dark mode follows the host color scheme unless the root sets data-ui-theme to light or dark.

No third-party source is included. References: Salve CSS (visual patterns), data-slot and WAI-ARIA APG (interaction patterns).

## Mobile and platform defaults
The kit owns app gutters, card padding, spacing rhythm, wrap behavior, visible focus, minimum control size (44 CSS px, 48 for coarse pointers), and safe-area insets. Use .ui-frame, .ui-card, .ui-stack, .ui-grid, .ui-bar, .ui-actions, .ui-field, .ui-list, and .ui-status rather than app-local spacing. Use light/dark from the host; fallback follows device color scheme. Test 320, 360, 768 and desktop widths, both orientations on phone, 200% zoom, soft keyboard, and reduced motion.

- **PWA:** run the reference with /demo/?pwa on HTTPS or localhost. Only the demo's static resources are cached; no data requests, credentials or model traffic. In an embedded Sol app, don't enable the service worker or assume installability. The toolkit itself registers nothing.
- **Android APK WebView:** keep the host in charge of permissions, links, safe-area policy and Android Back. Use native modal dialogs and let the embedder dismiss transient UI before navigating. No bridge is called by the toolkit. Use external styles/scripts compatible with Sol CSP. Verify on a real APK before rollout; the demo is not native integration.
- **Raygent and Tasks first:** the mock chat/composer and task list exercise the same menu, dialog and spacing as Files and Calendar. They do not access models, projects, accounts or real tasks.
