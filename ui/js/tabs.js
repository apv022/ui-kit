// Tabs for in-page panels (WAI-ARIA APG). Tabs that change the URL are links, not this.
//   <div class="ui-tablist" role="tablist" aria-label="Task views" data-ui-tabs>
//     <button role="tab" aria-selected="true" aria-controls="p1" id="t1">Details</button> ...
//   </div>
//   <div role="tabpanel" id="p1" aria-labelledby="t1">…</div>
// Manual activation by default (panels may load slowly over Sol); data-ui-activation="auto" opts in.
// Event: `ui:tab-change` on the tablist ({detail: {tab, panel}}).

export function init(root = document) {
  const ac = new AbortController();
  const {signal} = ac;
  const lists = [...root.querySelectorAll('[data-ui-tabs]')];
  for (const list of lists) setup(list, signal);
  return function destroy() { ac.abort(); };
}

function setup(list, signal) {
  const doc = list.ownerDocument;
  const vertical = list.getAttribute('aria-orientation') === 'vertical';
  const auto = list.dataset.uiActivation === 'auto';
  const tabs = () => [...list.querySelectorAll('[role="tab"]')].filter(t => !t.disabled);
  const panelOf = tab => doc.getElementById(tab.getAttribute('aria-controls'));

  const select = (tab, focus = true) => {
    for (const t of tabs()) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = panelOf(t);
      if (panel) panel.hidden = !on;
    }
    if (focus) tab.focus();
    list.dispatchEvent(new CustomEvent('ui:tab-change', {bubbles: true, detail: {tab, panel: panelOf(tab)}}));
  };

  const initial = tabs().find(t => t.getAttribute('aria-selected') === 'true') ?? tabs()[0];
  for (const t of tabs()) {
    t.type = 'button';
    const panel = panelOf(t);
    if (panel) {
      panel.setAttribute('role', 'tabpanel');
      if (!panel.hasAttribute('aria-labelledby') && t.id) panel.setAttribute('aria-labelledby', t.id);
      const first = panel.querySelector('a[href], button, input, select, textarea, [tabindex]');
      if (!first || panel.firstElementChild !== first) panel.tabIndex = 0;
    }
  }
  if (initial) select(initial, false);

  list.addEventListener('click', event => {
    const tab = event.target.closest('[role="tab"]');
    if (tab && list.contains(tab) && !tab.disabled) select(tab);
  }, {signal});

  list.addEventListener('keydown', event => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab) return;
    const all = tabs();
    const i = all.indexOf(tab);
    const rtl = getComputedStyle(list).direction === 'rtl';
    const next = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const prev = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    let target;
    if (event.key === next) target = all[(i + 1) % all.length];
    else if (event.key === prev) target = all[(i - 1 + all.length) % all.length];
    else if (event.key === 'Home') target = all[0];
    else if (event.key === 'End') target = all.at(-1);
    else if ((event.key === 'Enter' || event.key === ' ') && !auto) { event.preventDefault(); select(tab); return; }
    if (!target) return;
    event.preventDefault();
    if (auto) select(target);
    else { target.focus(); }
  }, {signal});

  // Roving tabindex follows focus in manual mode so Tab leaves the list from the focused tab's panel.
  list.addEventListener('focusin', event => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab || auto) return;
    for (const t of tabs()) t.tabIndex = t === tab || (t.getAttribute('aria-selected') === 'true' && !list.contains(doc.activeElement)) ? 0 : -1;
  }, {signal});
  list.addEventListener('focusout', () => {
    if (auto) return;
    queueMicrotask(() => {
      if (list.contains(doc.activeElement)) return;
      for (const t of tabs()) t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1;
    });
  }, {signal});
}
