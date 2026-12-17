// Multi-select collections with a bulk action bar (replaces the toolbar while anything is selected).
//   <div data-ui-selection>
//     <div class="ui-toolbar" data-ui-toolbar>…</div>
//     <div class="ui-bulkbar" data-ui-bulkbar hidden role="region" aria-label="Selection actions">
//       <span class="ui-bulkbar-count" data-ui-count></span> <button data-ui-select-clear>Cancel</button> …
//       <button data-ui-needs-selection>Delete</button>
//     </div>
//     <input type="checkbox" data-ui-select-all aria-label="Select all"> … <input type="checkbox" data-ui-select-item value="id">
//   </div>
// Shift+click selects a range. Escape inside the collection clears the selection.
// Event: `ui:selection-change` ({detail: {count, values}}).
import {announce, prepare} from './live.js';

export function init(root = document) {
  const ac = new AbortController();
  const {signal} = ac;
  prepare(root.ownerDocument ?? root);
  for (const scope of root.querySelectorAll('[data-ui-selection]')) setup(scope, signal);
  return function destroy() { ac.abort(); };
}

function setup(scope, signal) {
  const boxes = () => [...scope.querySelectorAll('input[data-ui-select-item]')].filter(b => !b.disabled);
  const all = scope.querySelector('input[data-ui-select-all]');
  const bar = scope.querySelector('[data-ui-bulkbar]');
  const toolbar = scope.querySelector('[data-ui-toolbar]');
  const template = scope.dataset.uiCountTemplate || '{n} selected';
  let anchor = null;
  let lastCount = -1;

  const sync = (announceIt = true) => {
    const list = boxes();
    const checked = list.filter(b => b.checked);
    const n = checked.length;
    if (all) {
      all.checked = n > 0 && n === list.length;
      all.indeterminate = n > 0 && n < list.length;
    }
    if (bar) {
      const active = scope.ownerDocument.activeElement;
      const entering = n > 0 && toolbar?.contains(active);
      const leaving = !n && bar.contains(active);
      if (toolbar) toolbar.hidden = n > 0;
      bar.hidden = n === 0;
      const count = bar.querySelector('[data-ui-count]');
      if (count) count.textContent = template.replace('{n}', n.toLocaleString());
      for (const b of bar.querySelectorAll('[data-ui-needs-selection]')) b.disabled = n === 0;
      // Keep keyboard focus inside the region that remains visible.
      if (entering) (bar.querySelector('button:enabled:not([hidden])') ?? checked[0]).focus();
      if (leaving) (all?.matches(':enabled') ? all : list[0])?.focus();
    }
    if (announceIt && n !== lastCount) announce(n ? template.replace('{n}', n.toLocaleString()) : 'Selection cleared', {doc: scope.ownerDocument});
    lastCount = n;
    scope.dispatchEvent(new CustomEvent('ui:selection-change', {bubbles: true, detail: {count: n, values: checked.map(b => b.value)}}));
  };

  scope.addEventListener('click', event => {
    const box = event.target.closest('input[data-ui-select-item]');
    if (box && event.shiftKey && anchor && anchor !== box) {
      const list = boxes();
      const [a, b] = [list.indexOf(anchor), list.indexOf(box)].sort((x, y) => x - y);
      for (const item of list.slice(a, b + 1)) item.checked = box.checked;
    }
    if (box) anchor = box;
    if (event.target.closest('[data-ui-select-clear]')) { for (const b of boxes()) b.checked = false; sync(); }
  }, {signal});

  scope.addEventListener('change', event => {
    if (event.target === all) for (const b of boxes()) b.checked = all.checked;
    if (event.target === all || event.target.matches('input[data-ui-select-item]')) sync();
  }, {signal});

  scope.addEventListener('keydown', event => {
    if (event.key === 'Escape' && boxes().some(b => b.checked) && !event.target.closest('dialog, [role="menu"]')) {
      for (const b of boxes()) b.checked = false;
      sync();
    }
  }, {signal});

  scope.uiSelectionSync = () => sync(false);
  sync(false);
}

/** Re-read checkboxes after the app re-renders rows. */
export function refresh(scope) { scope.uiSelectionSync?.(); }
