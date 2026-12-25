// Rows that keep their actions in line while there is room, and fold them behind one More button when there
// isn't. Write every action once, as an ordinary button or link in the row:
//   <ul class="ui-list" data-variant="grouped" data-ui-fold>
//     <li><div class="ui-row">
//       <div class="ui-row-main"><span class="ui-row-title">Cordless drill</span>…</div>
//       <div class="ui-row-actions">
//         <button class="ui-button" data-variant="primary">Lend</button>      <!-- stays -->
//         <button class="ui-button" data-variant="outline">Edit</button>      <!-- folds -->
//       </div></div></li>
// The primary button, icon buttons, steppers and anything with data-keep stay in the row. All rows fold together, so
// the list keeps one shape. data-ui-fold="always" folds at any width, for long lists. data-ui-fold-label names
// the button ("More for {title}" is the default; {title} is the row's title).
// A menu item clicks the real button, so its own listeners run; a dialog it opens gives focus back to More.
// Needs menu.js (auto.js loads both).
// Without this script the actions wrap onto a second line.
import {icon} from './icon.js';

let serial = 0;
const live = new WeakMap();

/** Call after changing what is in the rows' actions. Added and removed rows are noticed by themselves. */
export function refresh(list) { live.get(list)?.(true); }

export function init(root = document) {
  const stops = [...root.querySelectorAll('[data-ui-fold]')].map(bind);
  return function destroy() { stops.forEach(stop => stop()); };
}

function bind(list) {
  const doc = list.ownerDocument;
  const more = new Map(); // actions element -> {button, menu}
  let width = -1;

  const groups = () => [...list.querySelectorAll('.ui-row-actions')];
  const folds = box => [...box.children].filter(el => el.matches('.ui-button') &&
    !el.matches('[data-keep], [data-variant="primary"], .ui-icon-button'));

  function unfold() {
    delete list.dataset.folded;
    for (const box of groups()) for (const el of folds(box)) if ('uiFolded' in el.dataset) { el.hidden = false; delete el.dataset.uiFolded; }
    for (const {button, menu} of more.values()) { button.hidden = true; if (menu.matches(':popover-open')) menu.hidePopover(); }
  }
  // The row wraps by itself when the actions don't fit beside the words, so ask the browser rather than add up widths.
  function tooTight() {
    return groups().some(box => {
      const words = box.parentElement.querySelector('.ui-row-main');
      if (!words) return false;
      const items = [...box.children].filter(el => el.offsetWidth);
      return box.offsetTop >= words.offsetTop + words.offsetHeight - 1 ||
        items.some(el => el.offsetTop >= items[0].offsetTop + items[0].offsetHeight - 1);
    });
  }
  function fold() {
    list.dataset.folded = '';
    for (const box of groups()) {
      const extra = folds(box).filter(el => !el.hidden);
      if (!extra.length) continue;
      const m = more.get(box) ?? make(box);
      m.button.hidden = false;
      const held = extra.includes(doc.activeElement);
      for (const el of extra) { el.dataset.uiFolded = ''; el.hidden = true; }
      if (held) m.button.focus();
    }
  }
  function make(box) {
    const id = `ui-fold-${++serial}`;
    const title = box.parentElement.querySelector('.ui-row-title')?.textContent.trim() ?? '';
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'ui-button ui-icon-button';
    button.dataset.variant = 'quiet';
    button.dataset.uiMenu = id;
    button.dataset.uiAlign = 'end';
    button.dataset.uiTip = 'More';
    button.setAttribute('aria-label', (list.dataset.uiFoldLabel || 'More for {title}').replace('{title}', title).trim());
    button.setAttribute('aria-haspopup', 'menu');
    button.setAttribute('aria-expanded', 'false');
    button.append(icon('more', doc));
    const menu = doc.createElement('div');
    menu.className = 'ui-menu';
    menu.id = id;
    menu.popover = 'auto';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', button.getAttribute('aria-label'));
    // Fill it on the way in, so a button that was disabled or renamed since shows as it is now.
    const fill = () => menu.replaceChildren(...folds(box).filter(el => 'uiFolded' in el.dataset).map(el => itemFor(el, doc)));
    button.addEventListener('click', fill);
    button.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') fill(); });
    menu.addEventListener('ui:select', e => { const source = sources.get(e.detail.item); if (source) { e.stopPropagation(); source.click(); } });
    box.append(button, menu);
    const m = {button, menu};
    more.set(box, m);
    return m;
  }

  function update(force = false) {
    const now = list.clientWidth;
    if (!now || (!force && now === width)) return;
    width = now;
    for (const box of more.keys()) if (!list.contains(box)) more.delete(box);
    const back = [...more.values()].find(m => m.button === doc.activeElement);
    unfold();
    if (list.dataset.uiFold === 'always' || tooTight()) fold();
    if (back) { if (back.button.hidden) back.button.parentElement.querySelector('.ui-button:not([hidden])')?.focus(); else back.button.focus(); }
  }
  const size = new ResizeObserver(() => update());
  const rows = new MutationObserver(() => update(true));
  size.observe(list);
  rows.observe(list, {childList: true});
  live.set(list, update);
  update();
  return () => { size.disconnect(); rows.disconnect(); live.delete(list); unfold(); for (const {button, menu} of more.values()) { button.remove(); menu.remove(); } };
}

const sources = new WeakMap();
function itemFor(el, doc) {
  const link = el.matches('a[href]');
  const item = doc.createElement(link ? 'a' : 'button');
  if (link) { item.href = el.href; if (el.target) item.target = el.target; if (el.rel) item.rel = el.rel; } else item.type = 'button';
  const pressed = el.getAttribute('aria-pressed');
  item.setAttribute('role', pressed === null ? 'menuitem' : 'menuitemcheckbox');
  if (pressed !== null) item.setAttribute('aria-checked', pressed);
  item.tabIndex = -1;
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') item.setAttribute('aria-disabled', 'true');
  if (el.dataset.tone === 'danger' || el.dataset.variant === 'danger') item.dataset.tone = 'danger';
  const mark = el.querySelector('.ui-icon');
  if (mark) item.append(mark.cloneNode(true));
  item.append(el.getAttribute('aria-label') ?? el.textContent.trim());
  if (!link) sources.set(item, el);
  return item;
}
