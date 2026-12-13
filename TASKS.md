# Tasks
1. Pilot in Raygent (Chat/Coder shell, message list, composer when keyboard opens, artifact panel) and Tasks (selection toolbar, row/checkbox layout, filters, grouped actions). Replace duplicate styling before broadening scope. Preserve app data and permissions. Compare both to reference screens at 320/360/768/1440 px, light/dark, zoom and reduced motion.
2. Add shared empty, loading, error, offline and selection components with live announcements. Clean up long strings, small tap targets, layout shifts, scroll traps and nested overlays.
3. Verify Android APK WebView on phone: portrait/landscape, keyboard resizing, Back closes transient UI first, focus restoration, TalkBack/keyboard, resume, system font scale. Verify browser and installed PWA offline launch plus an update. No app/data or CDN cache in the toolkit.
4. Add screenshot baselines at narrow and desktop widths and regression tests for menus, dialogs, touch and clipping; keep browser-only checks separate from real-device results.
5. Migrate Files, Calendar and Notes after the Raygent/Tasks pilot. Keep each established primary branch; no production deploy or release without approval.
