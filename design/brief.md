# Design brief: UI kit v1

Written 2026-12-15 for the v1 rebuild against `UI-KIT-SPEC.md` (v1.0, research baseline 2026-12-14). It replaces no product brief: each app that adopts the kit still writes its own.

## Who uses it

- **Primary user:** APV, the owner of the Sol apps, technical, building and using them daily. They are also the person who reviews the kit.
- **Secondary users:** people APV shares a Sol app with (family, a few peers). Assume no technical knowledge, mixed devices, possibly screen-reader or large-text users. No research with them exists yet.
- **Consumers of the kit:** coding agents and APV building Sol apps. They need copyable markup, stable class and token names and explicit contracts more than they need a large catalog.

## Where it is used

The kit serves the browser UIs of Sol apps: RayChat (messaging), RayPass (passwords), Raygent (agent chat and canvases), Tasks, Notes, Files, Calendar and Ritbox (Git host). Each app is a Go service with a browser UI, opened from:

- an Arch Linux desktop browser (Chromium or Firefox) with keyboard and mouse;
- an Android phone, inside a thin WebView APK host or the browser, with touch, the on-screen keyboard and system back;
- occasionally a tablet or a short landscape window.

Sol connects the owner's machines over Tor, so round trips are slow (often seconds) and connections drop. Pending, stale, offline and retry states are therefore ordinary, not edge cases.

## Top tasks the kit must make easy

1. Scan a collection (tasks, files, messages, logins) and open one item without losing place.
2. Create or edit an item with a form that validates, keeps input on failure and explains how to fix it.
3. Act on several items at once (select, bulk delete) with confirmation and undo.
4. Understand and recover from slow, failed, offline and conflicting sync.
5. Change appearance (light, dark, density, text size, accent) once and have it stick.

## Content and data shapes

Short titles to long titles with no spaces (file names, URLs, hashes), timestamps across time zones, counts, status values, free-text notes, code snippets, user names in several scripts. Collections range from empty to a few thousand rows (Git history, file listings).

## Constraints

- Zero third-party runtime UI dependencies; no Node, npm, React or Electron to ship or use the kit (§1, §3).
- No CDN or remote assets; Sol apps run offline and under a restrictive CSP (no inline script, no inline style attributes from JS where avoidable).
- Must embed into Go `html/template` + `embed` services and into an Android WebView host.
- The existing v0 kit (`kit/`, `playbook/`, `demo/`) is in use as reference; it must keep working until apps migrate.

## Critical risks

- Slow Tor round trips hidden behind spinners or fake success.
- Destructive actions (delete logins, delete tasks) without confirmation or undo.
- Secrets (passwords in RayPass) leaking through UI state, URLs, logs or screenshots.
- Desktop layouts shrunk onto phones: sidebars, hover-only actions, tiny targets.
- A kit that looks like a generic SaaS template instead of a set of quiet tools.

## Accessibility needs

WCAG 2.2 AA as the target. Keyboard-complete flows, visible focus not hidden by sticky bars, 44 CSS px primary touch targets, 200% text and 320 px reflow, reduced motion, forced colors, RTL readiness.

## Existing brand

v0 established a neutral palette with one indigo accent, six accent presets (indigo, teal, plum, rust, forest, graphite), flat fills, hairlines only on lists, and system fonts. APV asked for "quieter surfaces" (TASKS.md). v1 keeps that grammar.

## Success criteria

- One complete flow (Tasks) works end to end, including failure and recovery, at 320 to 1920 px, light and dark, comfortable and compact, keyboard only.
- Automated accessibility scan reports no violations on the gallery and the flow.
- Shared CSS ≤ 30 KiB and JS ≤ 40 KiB compressed.
- A Go service can serve the kit with one import and render the same flow without JavaScript.

## Unknown

- How real secondary users use the apps; no usability sessions exist.
- Behaviour on APV's actual phone, WebView version and TalkBack; nothing here was run on a device.
- Final Sol CSP and whether Sol will own theme tokens (see the Sol appearance adapter task).
