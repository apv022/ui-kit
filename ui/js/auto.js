// Optional: initialise only the modules a page actually uses, loading each on demand.
//   <script type="module" src="/ui/js/auto.js"></script>   (or import {start} and call it with a root)
// Nothing is loaded for hooks that are not present.
const MODULES = [
  ['[data-ui-menu], [data-ui-fold]', () => import('./menu.js')],
  ['[data-ui-fold]', () => import('./fold.js')],
  ['.ui-icon-button, .ui-toggle, [data-collapse], [data-ui-tip]', () => import('./tip.js')],
  ['[data-ui-stepper]', () => import('./stepper.js')],
  ['[data-ui-dialog], dialog[data-ui-guard]', () => import('./dialog.js')],
  ['[data-ui-tabs]', () => import('./tabs.js')],
  ['form[data-ui-validate]', () => import('./form.js')],
  ['[data-ui-selection]', () => import('./selection.js')],
  ['table[data-ui-sortable]', () => import('./sort.js')],
  ['[data-ui-pref]', () => import('./prefs.js')],
  ['[data-ui-choice]', () => import('./choice.js')],
  ['input.ui-range', () => import('./range.js')],
  ['[data-ui-segmented], .ui-chips[data-ui-single]', () => import('./segmented.js')],
];

export async function start(root = document) {
  const destroyers = [];
  await Promise.all(MODULES.filter(([sel]) => root.querySelector(sel)).map(async ([, load]) => {
    const mod = await load();
    destroyers.push(mod.init(root));
  }));
  return () => destroyers.forEach(d => d());
}

// Loading this file starts it on the whole document. Import the modules directly for manual control.
export const ready = start(document);
