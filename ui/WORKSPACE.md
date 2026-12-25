# Apps, Home and settings

[Compare the original and revised screens](../design/workspace/README.md) · [Contact sheet](../design/workspace/board.png)

The example opts into `data-ui-directory` on `.ui-workspace`. It adds grouped headings, a tinted active trigger, a raised menu and `.ui-directory-launch` buttons with a `.ui-directory-icon` tile. The opt-in preserves the original workspace defaults and keeps the existing action order, preference keys, menu module and 48rem breakpoint. Use the matching CSS bundle and local sprite for the new pin icon.

[Run the example](examples/workspace/) from the gallery. Copy only the pieces the app needs. The production CSS, local sprite and optional ES modules work offline when served locally. No external font, icon library, framework or remote inventory is required.

## Decide where a command belongs

| Surface | User intent | Placement and behavior |
| --- | --- | --- |
| Home | Resume a frequent task | Show only explicitly pinned actions, in user order. An empty Home links to Apps. Unpin removes a shortcut without changing the app. |
| Apps | Find or launch an installed app | Render every available app once from inventory. Use a full-name launch control and separate More button. Keep unavailable apps labelled with reason and recovery. For long lists add name search and an explicit no-results state. |
| App header | Operate on this app | Keep title and More in the same positions. Put at most one frequent creation action beside them. More lists app commands, pin controls, app settings, help/about, then separated destructive commands. Omit unsupported commands. |
| Item row | Operate on one item | Name the trigger “Actions for {name}”. Show relevant verbs in the same order as above. Pin labels name their destination. Long press and right click may open the same menu. |
| Settings | Change a durable preference | Give each preference one address. Link to it from other contexts. Keep routine commands, build logs and repeat actions out of the index. |

A standalone product can substitute its own destinations. Inside a host keep one owner for global navigation, Back and safe areas. In a repository, keep project settings with that project and show only authorized commands. Include scope in the page title if two scopes share a label.

### Settings map

Use a short index with a sentence or two examples under each group. Omit empty groups. The runnable subset is Appearance, Permissions and Connections. Larger integrations can use the full map below.

| Group | Contents | Keep separate |
| --- | --- | --- |
| Account | Active identity, profile, sessions | Switch identity from the account menu. Confirm sign-out when drafts are at risk. |
| Appearance | Theme, look, text size, density, reduced motion | Honor stored preferences before first paint. Start dark in this workspace when unset. |
| Apps & Home | Installed apps, defaults, pinned actions and order | Link to Apps for details. Keep launcher order separate from Home placement. |
| Permissions | App → capability → scope, effective access and source | Group by installation ID within account. Consolidate duplicate observations, retain different scopes. |
| Connections | Endpoints, sync, last result, retry and add | Keep diagnostics under Details. Removing an endpoint requires its name, impact and Cancel. |
| Notifications | Delivery, quiet hours and per-app overrides | Explain OS-level blocks with a route to the system control. |
| Storage & data | Usage, export, retention, local copies | Explain local versus remote deletion before consent. |
| About & support | Version, integrity, diagnostics, help | Redact secrets before exporting reports. |

Use one labelled `.ui-setting` per decision in a `.ui-settings-group`. Use a switch for an immediate Boolean, `bindChoice` for a short finite set, a slider with a readable value for a continuous range, and a chevron link for details. Explicit Save belongs to a draft editor. Secondary pages have a heading, a parent link and a stable URL. When discovery becomes slow, search names and synonyms across groups, show the breadcrumb and link to the canonical row.

### Data and state

Use [inventory.js](js/inventory.js) for display. Feed `resolvePins(savedIds, availableActions)` **authorized** actions with stable unique IDs. For multiple actions per app use an opaque ID scoped to installation and command. Persist ordered IDs per account and device. Re-resolve after inventory changes, never store executable URLs in preferences, and check access again on launch. The example uses one action per app, local demo IDs, and a session fallback when storage is blocked. Launching illustrates intent in a status message. Connection and grant edits reset on reload.

Feed `groupPermissions` effective records for one account in oldest-to-newest order. Last observation wins only for identical installation, capability and scope. Resolve policy conflicts upstream. Never infer authorization from grouping, a label, or a saved pin. For a pending change disable only the affected control, announce success, and restore the last confirmed value with a retry message on failure.

## Presentation contract

Use [workspace.css](css/workspace.css) with [component tokens](tokens/components.css). These values are kit decisions.

| Role | Default | Rule |
| --- | --- | --- |
| Frame | `--ui-workspace-rail` 15rem, `--ui-workspace-content` 44rem | At 48rem and wider float a rounded, shadowed rail beside the reading column. Keep the selected tile filled with `--ui-selected` and marked current. Below 48rem use the same links in a wrapping top row. |
| Rhythm | `--ui-p-space-1…6` = 4, 8, 12, 16, 24, 32 at 16px root | Use 4 within a label, 8 between controls, 12 between icon and copy, 16 inside rows and 24 between groups. Prefer one surface with quiet dividers. |
| Type | System stack, 1rem/1.5 body, .875rem secondary, 1.375rem section, 1.875rem page | Let user text scaling win. Wrap values, hostnames and commands. Use weight for headings and sentence case for actions. |
| Targets | `--ui-workspace-target` ≥40px at default desktop size, ≥48px on phones or coarse input | Comfortable uses 44px on desktop. Compact keeps a 40px floor at default type. A labelled switch's full row is clickable. |
| Buttons | Compact by default ([rules](PATTERNS.md#buttons-compact-first)). `.ui-button` neutral, primary for the leading task, quiet for navigation and More | Use text verbs. Reserve filled danger for the final destructive confirmation. Focus Cancel, or the heading if the message needs to scroll. Keep the list free of repeated red fills. |
| Icons | Local `icon()`, 1.25em outline with 1.75 stroke | home/grid/settings for destinations, more for commands, arrow-start for Back, lock for access, trash for deletion. Keep app identity separate. Hide decorative SVGs from assistive tech and name icon buttons. |
| Status | success + Connected, sync + Connecting, offline + Offline, warning + Needs attention | Show text even without color. Announce changes once in a persistent polite status region. Reserve alerts for immediate intervention. Include retry or details for failures. |

Use a flexible text column with zero minimum and `overflow-wrap:anywhere`. Let the document scroll. Bound the rail to the dynamic viewport, let menus scroll and keep all four edges clear of device insets. Use `viewport-fit=cover` and kit inset tokens, or `data-ui-insets="host"` when already padded. Avoid fixed row heights and clipping to hide overflow. When an on-screen keyboard reduces space, scroll the focused field and actions into view.

## Release rubric

Fail a screen if any applicable check fails. Record browser, viewport, input and evidence. Mark untested device behavior explicitly.

1. Start at the gallery, open Apps and settings. At 320, 390, 768 and 1440 CSS px, reach the last app and read every long value. Repeat with 200% text, 400% browser zoom at 1280px, landscape and a keyboard open. No page-level sideways scroll or obscured focus.
2. Pin from Apps by keyboard, reload, launch from Home and unpin. Test missing IDs, duplicates, renames, revoked actions, blocked storage and an empty inventory. No hardcoded shortcuts survive.
3. Find Permissions from Settings. Two duplicate grants and one different scope show one app heading with distinct controls. Switch by keyboard. Back returns to the index. Changing account cannot expose old grants.
4. In Connections, verify text and icon for each state. More opens with Enter or Space. Arrows move, Escape returns focus. Remove names the target. Cancel leaves it intact. Confirm removes only that row and moves focus to a surviving control or heading.
5. Check both themes, all looks, forced colors and reduced motion. Require 4.5:1 body contrast, 3:1 large text and essential non-text boundaries, visible keyboard focus, current destination and accessible names. Check screen-reader announcements and touch targets on hardware.
6. Rebuild and run the repository checks in AGENTS.md. Also start `go run ./ui/cmd/uikit-serve` and run `node tools/qa/workspace.mjs` from the root after installing QA dependencies. The browser test accepts an alternate origin and optional existing screenshot directory.

## Evidence behind the choices

- [Android adaptive navigation](https://developer.android.com/develop/adaptive-apps/guides/build-adaptive-navigation) changes presentation with available width. Keep destination order stable as the Sol rail folds. [Android Home shortcuts](https://support.google.com/android/answer/9450271) distinguish an application from a task inside it. Provide a visible keyboard-accessible pin command.
- [Android settings organization](https://developer.android.com/develop/ui/views/components/settings/organize-your-settings) uses categories and child screens. [VS Code Settings](https://code.visualstudio.com/docs/configure/settings) demonstrates scope and search. Use scoped headings and deep links when an index grows.
- Fluent 2 explains [proximity and the four-unit grid](https://fluent2.microsoft.design/layout), [native typography](https://fluent2.microsoft.design/typography), [icon sizing](https://fluent2.microsoft.design/iconography) and [button emphasis](https://fluent2.microsoft.design/components/web/react/core/button/usage). Apply those relationships with the existing sprite and palette.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) covers reflow, contrast, focus, target size and status messages (1.4.3, 1.4.10–11, 2.4.7, 2.4.11, 2.5.8, 4.1.3). The kit's touch target exceeds the 24 CSS px AA minimum. Follow the [APG menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) for keyboard entry and expanded state. MDN documents [safe-area env()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/env) and [wrapping unbroken strings](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap).
- Read-only product review covered Sol 692932d (`ui/home/home.css`, `grid.js`, Android `MenuPins.java`), GitBox 09b6f11 (`ui/pages.html`, admin-scoped repository settings) and Freemanmarket f8151e6 (`app/src/ui/views/settings.js`, network and moderation mixed with integrity and repeated danger controls). The example uses synthetic data and existing kit assets.
