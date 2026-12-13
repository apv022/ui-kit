# UI Kit: agent design guidance

Read TASKS.md for current work. This is a general-purpose design guide and optional component catalog for any app, not a required framework. Use the established branch.

- Start from the app's primary task and audience. Keep its own visual identity. Select only the patterns, tokens, CSS, or examples that help. Standalone apps do not need Sol, and the Sol adapter is optional.
- Custom components are encouraged when they fit better. Match the app's typography, spacing, hierarchy and interaction conventions; follow the accessibility and mobile checks below. Do not force a screen into a kit component.
- Prefer a clear primary action, flat surfaces, deliberate density, and visual hierarchy. Remove decorative borders, repeated cards, competing accents and unnecessary chrome. Keep visible keyboard focus and necessary input boundaries.
- Check narrow and wide layouts, touch targets, zoom, themes and keyboard/focus behavior with real content. Distinguish browser simulation from device tests. Keep shared kit examples dependency-free with external CSS and optional vanilla JS.
- No live Sol app changes or deployments as part of toolkit work. Test real behavior before pushing code.
- Catalog: `playbook/index.html` lists pick-and-choose examples, a review checklist and a non-Sol example app. Every example must load with no console errors, not overflow at 320px, and keep accent contrast.
