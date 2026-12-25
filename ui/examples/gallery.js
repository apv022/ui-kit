// Gallery wiring. Kit modules are imported directly; the demo handlers below are gallery-only.
import * as menu from '../js/menu.js';
import * as dialog from '../js/dialog.js';
import * as tabs from '../js/tabs.js';
import * as form from '../js/form.js';
import * as selection from '../js/selection.js';
import * as sort from '../js/sort.js';
import * as tip from '../js/tip.js';
import * as prefs from '../js/prefs.js';
import {toast, init as initToasts} from '../js/toast.js';
import {announce} from '../js/live.js';
import {dismissTop} from '../js/dismiss.js';

const doc = document;
for (const mod of [menu, dialog, tabs, form, selection, sort, tip, prefs]) mod.init(doc);
initToasts(doc);

// Hosts (Android WebView, iOS) can call this for their back gesture.
globalThis.uiDismissTop = () => dismissTop(doc);

// Copy the sidebar links into the compact navigation sheet.
const navCopy = doc.querySelector('[data-gallery-nav-copy]');
for (const link of doc.querySelectorAll('[data-gallery-nav] a')) {
  const a = link.cloneNode(true);
  a.setAttribute('data-ui-close', '');
  navCopy.append(a);
}

// Direction toggle (gallery only, not stored).
const dirSelect = doc.querySelector('[data-demo-dir]');
dirSelect.addEventListener('change', () => { doc.documentElement.dir = dirSelect.value; });

doc.querySelector('[data-demo-reset]').addEventListener('click', () => {
  prefs.reset(doc);
  for (const control of doc.querySelectorAll('[data-ui-pref]')) control.value = prefs.load()[control.dataset.uiPref];
  doc.documentElement.dir = 'ltr';
  dirSelect.value = 'ltr';
  announce('Appearance reset');
});

// Toggle buttons.
for (const b of doc.querySelectorAll('[data-demo-toggle], .ui-button-group [aria-pressed]')) {
  b.addEventListener('click', () => {
    const group = b.closest('.ui-button-group');
    if (group) for (const other of group.querySelectorAll('[aria-pressed]')) other.setAttribute('aria-pressed', String(other === b));
    else b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  });
}

// Pending demo: busy for 2 s, duplicate presses ignored.
const pendingButton = doc.querySelector('[data-demo-pending]');
pendingButton.addEventListener('click', () => {
  if (pendingButton.getAttribute('aria-busy') === 'true') return;
  const label = pendingButton.textContent;
  pendingButton.setAttribute('aria-busy', 'true');
  pendingButton.textContent = 'Saving…';
  announce('Saving');
  setTimeout(() => {
    pendingButton.removeAttribute('aria-busy');
    pendingButton.textContent = label;
    announce('Saved');
  }, 2000);
});

// Range output.
const range = doc.getElementById('g-range');
const rangeOut = doc.getElementById('g-range-out');
range.addEventListener('input', () => { rangeOut.textContent = `${range.value} minutes`; });

// Validation demo.
const demoForm = doc.getElementById('demo-form');
const formResult = doc.querySelector('[data-demo-form-result]');
demoForm.addEventListener('ui:submit', event => {
  form.setPending(demoForm, true, event.detail.submitter);
  setTimeout(() => {
    form.setPending(demoForm, false);
    formResult.textContent = `Added "${event.detail.formData.get('title')}" (demo only, nothing was sent).`;
  }, 800);
});
demoForm.addEventListener('reset', () => { form.clearErrors(demoForm); formResult.textContent = ''; });

// Menu results.
const menuResult = doc.querySelector('[data-demo-menu-result]');
doc.addEventListener('ui:select', event => {
  const {value, item} = event.detail;
  if (item.hasAttribute('data-ui-dialog')) return;
  if (value === 'delete') { confirmDelete(); return; }
  menuResult.textContent = item.getAttribute('role') === 'menuitemradio' ? `Sorted by ${item.textContent.trim()}` : `Chose "${item.textContent.trim()}"`;
});

async function confirmDelete() {
  const ok = await dialog.confirm({
    title: 'Delete the list "Errands"?',
    body: 'Its 12 tasks are deleted too. You can undo for a few seconds afterwards.',
    confirmLabel: 'Delete list',
    tone: 'danger',
  });
  if (ok) toast('List "Errands" deleted', {action: {label: 'Undo', onAction: () => toast('List restored')}});
  else menuResult.textContent = 'Kept the list.';
}
doc.querySelector('[data-demo-confirm]').addEventListener('click', confirmDelete);

// Toast demos.
for (const b of doc.querySelectorAll('[data-demo-toast]')) {
  b.addEventListener('click', () => {
    const kind = b.dataset.demoToast;
    if (kind === 'plain') toast('Link copied');
    if (kind === 'undo') toast('3 tasks marked done', {action: {label: 'Undo', onAction: () => toast('Marked as open again')}});
    if (kind === 'error') toast("Couldn't reach the server. Your changes are kept on this device.", {tone: 'danger', action: {label: 'Retry', onAction: () => toast('Saved')}});
  });
}

// Icon grid, read from the sprite so it never drifts.
const iconList = doc.querySelector('[data-gallery-icons]');
const spriteHref = new URL('../icons/sprite.svg', import.meta.url).href;
fetch(spriteHref).then(r => r.text()).then(text => {
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml');
  const NS = 'http://www.w3.org/2000/svg';
  for (const symbol of svg.querySelectorAll('symbol[id]')) {
    const li = doc.createElement('li');
    const icon = doc.createElementNS(NS, 'svg');
    icon.setAttribute('class', 'ui-icon');
    icon.setAttribute('aria-hidden', 'true');
    const use = doc.createElementNS(NS, 'use');
    use.setAttribute('href', `${spriteHref}#${symbol.id}`);
    icon.append(use);
    const name = doc.createElement('code');
    name.textContent = symbol.id;
    li.append(icon, name);
    iconList.append(li);
  }
}).catch(() => {
  const li = doc.createElement('li');
  li.textContent = 'Icons need the gallery served over HTTP.';
  iconList.append(li);
});
