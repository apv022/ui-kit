# Tasks

## Verified state (2026-12-13, desktop Chromium headless shell only)
Standalone neutral palette with one blue-indigo accent; Sol is opt-in via kit/sol-adapter.css. Shared spacing tokens, mobile gutters, 48px touch targets, visible focus. Adaptive detail panel: inline side pane at 64rem+, modal bottom sheet below, or a non-modal dock above the Raygent composer. Tasks has one bulk-action bar (cancel, live count, Reopen, Complete) that stays one row at 320-1440px.

Checks run: tests/ in Chromium, 87 checks, 87 passed, 0 failed (menus, dialogs, host dismiss, contrast light/dark, fit at 320/360/768/1440 in both themes, composer and docked artifact at 360x400 and 320x360 with a two-line prompt). The out-of-repo Playwright harness also passed: no horizontal overflow at 320/360/768/1440 light/dark, 200% text and 2x pinch zoom, Tab focus ring, Escape and host Back focus restoration, safe-area insets, Sol adapter, offline PWA reload, and a service-worker update that replaces the old cache. Not yet run: headless Firefox (screenshot mode timed out) and any real device.

## Open
1. Verify the Android APK WebView on a phone: portrait/landscape, real keyboard resizing with the docked artifact and composer, Back closes transient UI first (`dismiss()`, `dismissTransient()`), focus restoration, TalkBack/keyboard, resume, system font scale. Verify the installed PWA offline launch and update on the device. Desktop viewports only simulate this.
2. Next step: pilot in Raygent (Chat/Coder shell, message list, composer, artifact dock) and Tasks (selection bar, row/checkbox layout, filters). Replace duplicate styling before broadening scope. Preserve app data and permissions.
3. Add screenshot baselines at narrow and desktop widths in the repo, and keep browser-only checks separate from real-device results. Add a Firefox run; Firefox lacks `field-sizing`, so the composer will not auto-grow there.
4. Migrate Files, Calendar and Notes after the Raygent/Tasks pilot. Keep each established primary branch; no production deploy or release without approval.
