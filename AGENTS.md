# UI Kit: agent design guidance

Read TASKS.md for current work. New work goes in v1 (`ui/`, documented in `ui/README.md`, built to `UI-KIT-SPEC.md`); `kit/`, `playbook/`, `demo/` and `tests/` are v0 and stay unchanged unless APV asks. This is a general-purpose design guide and optional component catalog for any app, not a required framework. Use the established branch.

- Start from the app's primary task and audience. Keep its own visual identity. Select only the patterns, tokens, CSS, or examples that help. Standalone apps do not need Sol, and the Sol adapter is optional.
- Custom components are encouraged when they fit better. Match the app's typography, spacing, hierarchy and interaction conventions; follow the accessibility and mobile checks below. Do not force a screen into a kit component.
- Prefer a clear primary action, flat surfaces, deliberate density, and visual hierarchy. Remove decorative borders, repeated cards, competing accents and unnecessary chrome. Keep visible keyboard focus and necessary input boundaries.
- Check narrow and wide layouts, touch targets, zoom, themes and keyboard/focus behavior with real content. Distinguish browser simulation from device tests. Keep shared kit examples dependency-free with external CSS and optional vanilla JS.
- No live Sol app changes or deployments as part of toolkit work. Test real behavior before pushing code.
- Catalog: `playbook/index.html` lists pick-and-choose examples, a review checklist and a non-Sol example app. Every example must load with no console errors, not overflow at 320px, and keep accent contrast.
- v1 checks before pushing: after any CSS change run `go run ./ui/cmd/uikit-bundle`; then `go test ./...` and, from `tools/qa` (`npm ci` once, development only), `node run.mjs --example http://127.0.0.1:8090` with the Go example running. Record results in `design/qa.md`. v1 pages must work under `default-src 'self'`: no inline styles, scripts or `innerHTML`.
- Before building screens, open `ui/examples/patterns/` and `ui/PATTERNS.md`, and start from `ui/examples/media/` for a media or player app. Settings are `.ui-setting` rows in `.ui-settings-group`s with a switch, slider or value on the right and a `choose()` menu for values, never a bare button per setting. Respect the user's `data-ui-look` (Default, Glass, Material You) instead of hard-coding one finish.
- After v1.1 changes also run `node v2.mjs` from `tools/qa` (it serves the repository itself) and look at its screenshots (`--shots DIR`).
