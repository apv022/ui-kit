# Workspace visual review

[Open the contact sheet](board.png) · [Interactive board](index.html) (open locally or serve at `/design/workspace/`)

![Original kit screenshots comparing settings and menus before and after](board.png)

## Inspect the same task across widths

All links below are actual viewport captures of the running UI kit, at device scale 1 with reduced motion. The two narrow widths emulate touch. No reconstruction, device frame, camera photo or third-party screenshot is included. The **before** folder is frozen at [683e159](https://github.com/apv022/ui-kit/commit/683e159c12cf57abd1fd051908ca0af830608e2e). The data is fictitious.

| CSS pixels | Original | Current |
| --- | --- | --- |
| 320 × 640 | [Settings](before/settings-320.png) · [Menu](before/menu-320.png) | [Settings](settings-320.png) · [Menu](menu-320.png) · [Apps](apps-320.png) · [Pins](home-320.png) · [Connections](connections-320.png) |
| 390 × 844 | [Settings](before/settings-390.png) · [Menu](before/menu-390.png) | [Settings](settings-390.png) · [Menu](menu-390.png) · [Apps](apps-390.png) · [Pins](home-390.png) · [Connections](connections-390.png) |
| 768 × 900 | [Settings](before/settings-768.png) · [Menu](before/menu-768.png) | [Settings](settings-768.png) · [Menu](menu-768.png) · [Apps](apps-768.png) · [Pins](home-768.png) · [Connections](connections-768.png) |
| 1440 × 900 | [Settings](before/settings-1440.png) · [Menu](before/menu-1440.png) | [Settings](settings-1440.png) · [Menu](menu-1440.png) · [Apps](apps-1440.png) · [Pins](home-1440.png) · [Connections](connections-1440.png) |

## What changed after looking

At 390 the original title sat below the navigation and a gallery masthead. Moving demo metadata below the list reclaimed the top of the screen. Appearance now stands alone, while Permissions and Connections sit together under Access and sync. The icon tiles use color as a secondary cue. At 320, check the long studio name and the two-line server address. Both leave a separate More target.

In the original app list, an open menu visually merged into the rows. The menu now uses a raised surface, icons and an end edge shared with the tinted trigger. The focus ring follows the selected action. In the first revision app icons were separate from the launch target. Moving the tile, label and optional pin note into one button made the entire leading area clickable. The 768 and 1440 views preserve the floating Sol rail and a bounded reading column.

## Visual sources inspected

The measurements here are decoded image pixels. The publishers do not specify CSS viewport dimensions. Store previews are vendor-composed promotional examples, so spacing was judged by eye. No signed-in sessions were used.

| Public source | Visual observation | Translation to this kit |
| --- | --- | --- |
| [X for iPhone](https://apps.apple.com/us/app/x/id333903271), “Reach anyone” post detail, 300 × 649 | The author line and body dominate a black canvas. A small overflow control sits at the far edge and secondary metrics recede. | Keep names bright and More quiet. Emphasize the trigger only while its menu is open. |
| [ChatGPT for iPhone](https://apps.apple.com/us/app/chatgpt/id6448311069), “Get quick answers”, 300 × 649 | A sparse header frames a reading column. Small utilities sit close to their content and the composer is a distinct surface. | Remove the competing utility header. Separate the floating launcher from the content without framing every row. |
| [Spotify for iPhone](https://apps.apple.com/us/app/spotify-music-and-podcasts/id324684580), playlist preview, 300 × 650 | Artwork, track name and artist align in repeatable columns with More on the right. | Use consistent small leading tiles, left-aligned titles and descriptions, and a fixed trailing hit area. |
| [Spotify desktop](https://newsroom.spotify.com/2023-06-20/spotify-desktop-experience-redesign-your-library-now-playing-views-customize/), [official monitor image](https://storage.googleapis.com/pr-newsroom-wp/1/2023/06/Screenshot-2023-06-20-at-8.04.43-AM-1.png), 1500 × 841 | The dated 2023 example separates library, center content and playback context with dark gutters. | Keep the local two-column layout and its negative space. Only add a third pane for a real secondary task. |
| [VS Code settings](https://code.visualstudio.com/docs/configure/settings), [User scope](https://code.visualstudio.com/assets/docs/configure/settings/settings-editor-user-tab.png), 1285 × 466, [More actions](https://code.visualstudio.com/assets/docs/configure/settings/more-actions-context-menu.png), 1092 × 630 | Section names and active category lead to a detail surface. A contextual menu opens next to a visibly targeted setting. | Keep group headings short and preserve the menu's visual attachment to one row. |

### Source comparisons

- [Material Android rail illustration](https://github.com/material-components/material-components-android/blob/master/docs/components/assets/navigationrail/navigation-rail-expressive.png), 1352 × 1262, shows Timer selected with an icon pill when collapsed and an icon plus label when expanded. Keep a labelled selected tile in both orientations.
- [Fluent UI NavItem](https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-nav/library/src/components/NavItem/useNavItemStyles.styles.ts) applies separate icon, content, indicator and density styles. [Shared styles](https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-nav/library/src/components/sharedNavStyles.styles.ts) strengthen selected text. Our selected icon stroke and weight reinforce the existing fill.
- [Radix dropdown source](https://github.com/radix-ui/primitives/blob/main/packages/react/dropdown-menu/src/dropdown-menu.tsx) handles keyboard opening and close autofocus. Use real Enter and focus in the screenshot test so a static menu mock cannot mask a broken active state.

## Repeat the review

1. Install the pinned development tools once with `npm ci` in `tools/qa`. Run `node tools/qa/workspace-visual.mjs` from the root. It serves the checkout, opens the built example, activates Calendar with Enter, checks placement and focus, and pins Calendar and Tasks through the menus.
2. The default run checks all 20 original-size current renders. It flags any pixel differing by more than two levels per 8-bit channel. It checks the scaled board for broken images and overflow separately. Inspect mismatches under `tools/qa/node_modules/.visual-review/`. Use the same Chromium package, system fonts and OS for comparisons. Rasterization and font metrics vary across machines.
3. Check the real gallery entry with `tools/qa/workspace.mjs` as described in [the contract](../../ui/WORKSPACE.md). Inspect titles, dividers, state labels, glyphs, menu placement and truncation at each width. Check keyboard and touch separately.
4. For an intended change run `node tools/qa/workspace-visual.mjs --update` and inspect the board and individual images before committing. This replaces only current captures. Keep the historic originals fixed. The capture harness is development-only.
