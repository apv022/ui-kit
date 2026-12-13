# Tasks

## Verified state (2026-12-13, desktop Chromium headless shell only)
Standalone neutral palette with one blue-indigo accent; Sol is opt-in via kit/sol-adapter.css. Shared spacing tokens, mobile gutters, 48px touch targets, visible focus. Adaptive detail panel: inline side pane at 64rem+, modal bottom sheet below, or a non-modal dock above the Raygent composer. Tasks has one bulk-action bar (cancel, live count, Reopen, Complete) that stays one row at 320-1440px.

Checks run: tests/ in Chromium, 87 checks, 87 passed, 0 failed (menus, dialogs, host dismiss, contrast light/dark, fit at 320/360/768/1440 in both themes, composer and docked artifact at 360x400 and 320x360 with a two-line prompt). The out-of-repo Playwright harness also passed: no horizontal overflow at 320/360/768/1440 light/dark, 200% text and 2x pinch zoom, Tab focus ring, Escape and host Back focus restoration, safe-area insets, Sol adapter, offline PWA reload, and a service-worker update that replaces the old cache. Not yet run: headless Firefox (screenshot mode timed out) and any real device.

## Product direction: design playbook first, optional UI code

- Make `AGENTS.md` the entry point for app-building agents. Give concrete guidance, a pick-and-choose catalog, minimal runnable examples, and a short review checklist. Tokens, CSS components, and behavior helpers are optional references, not a framework, mandatory dependencies, or requirements to use the Sol look.
- Show a standalone non-Sol example using guidance only and an app-specific custom component alongside one selectively reused kit pattern. Review hierarchy, mobile spacing, keyboard/focus, contrast, real content and responsive behavior. Local CSS and custom components are welcome; consistency and fit matter more than component reuse.
- For upcoming Sol app polish, adopt only patterns that solve a real issue. Do not force wholesale kit migration or couple an app to the demos.

## Open
1. Verify the Android APK WebView on a phone: portrait/landscape, real keyboard resizing with the docked artifact and composer, Back closes transient UI first (`dismiss()`, `dismissTransient()`), focus restoration, TalkBack/keyboard, resume, system font scale. Verify the installed PWA offline launch and update on the device. Desktop viewports only simulate this.
2. Next step: pilot in Raygent (Chat/Coder shell, message list, composer, artifact dock) and Tasks (selection bar, row/checkbox layout, filters). Replace duplicate styling before broadening scope. Preserve app data and permissions.
3. Add screenshot baselines at narrow and desktop widths in the repo, and keep browser-only checks separate from real-device results. Add a Firefox run; Firefox lacks `field-sizing`, so the composer will not auto-grow there.
4. Consider selectively reusing useful patterns in Files, Calendar and Notes after the Raygent/Tasks pilot. Keep each established primary branch; no production deploy or release without approval.

## Next visual pass: quieter surfaces and app-specific layouts

- Separate passive separators, interactive input boundaries, and keyboard focus. Prefer neutral surface fills for the composer and ordinary controls, hairlines only where they clarify structure, and one visible focus ring. Preserve accessible contrast, touch targets and focus restoration; do not remove focus or replace all boundaries with low contrast.
- Make accent overrides first-class: document `--ui-accent`, `--ui-on-accent` and `--ui-soft` for light/dark, confirm the Sol adapter inherits the host accent, and show two alternate themes in the reference page. A future in-app picker must persist only a user choice and preserve contrast. Until then this is CSS-configurable, not a setting.
- Pilot real Raygent first. Map from the [official ChatGPT mobile guide](https://help.openai.com/en/articles/20001723-using-the-new-experience-in-the-chatgpt-mobile-app) and [Android screenshots](https://play.google.com/store/apps/details?id=com.openai.chatgpt): chat/thread and composer front and center; history/search/archive in a drawer on phone; attachments in one action menu; Coder gets its own workspace; Canvas docks on narrow screens and uses the side pane on desktop. Use the layout principles only, not OpenAI branding or platform-specific features. Before fixing the general shell, reproduce and fix the live 360px short viewport where Send and Close drop out of view with an artifact open and a two-line draft. Validate keyboard, Back, safe areas and draft retention in the APK separately from browser viewport simulation.
- Notes is document-first: plain list and readable editor, contextual formatting and voice controls. Files and Tasks use flat lists and reveal the single bulk bar only when an item is selected. Preserve existing workflows rather than making these apps look like chat. Migrate after the Raygent pilot is verified.
- Use [Deslop](https://github.com/kmaida/deslop-skills) as a review reference only. No package or skill install required; keep applications build-free and dependency-free.
