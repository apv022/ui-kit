// Tool shed: a small made-up app that shows the page patterns. Nothing is saved or sent.
import {ready} from '../../js/auto.js';
import {refresh} from '../../js/fold.js';
import {bindChoice} from '../../js/choice.js';
import {toast, init as initToasts} from '../../js/toast.js';
import {load, apply, save} from '../../js/prefs.js';
import {dismissTop} from '../../js/dismiss.js';

const doc = document, root = doc.documentElement;
const $ = sel => doc.querySelector(sel);
const params = new URLSearchParams(location.search); // ?look= ?theme= ?buttons=roomy, for screenshots
const prefs = load();
for (const key of ['look', 'theme']) if (params.has(key)) prefs[key] = params.get(key);
apply(prefs);
initToasts(doc);
globalThis.uiDismissTop = () => dismissTop(doc);

// ---- one view at a time ----
const views = [...doc.querySelectorAll('[data-view]')];
function show(first) {
  const name = views.some(v => v.dataset.view === location.hash.slice(1)) ? location.hash.slice(1) : 'mine';
  for (const v of views) v.hidden = v.dataset.view !== name;
  const view = views.find(v => !v.hidden);
  for (const a of doc.querySelectorAll('.ui-nav a, .ui-tabbar a')) {
    if (a.hash === `#${name}` || (name === 'add' && a.hash === '#mine')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  doc.title = `${view.querySelector('h1').textContent} · Tool shed`;
  if (!first) { scrollTo(0, 0); $('#main').focus({preventScroll: true}); }
}
addEventListener('hashchange', () => { if (views.some(v => `#${v.dataset.view}` === location.hash)) show(false); });
show(true);

// ---- search and filter ----
let which = 'all';
const rows = [...doc.querySelectorAll('[data-view="all"] li')];
function filter() {
  const words = $('[data-filter]').value.trim().toLowerCase();
  for (const li of rows) li.hidden = !li.querySelector('.ui-row-title').textContent.toLowerCase().includes(words) || (which === 'home' && !li.querySelector('[data-tone="success"]'));
  const none = rows.every(li => li.hidden);
  rows[0].parentElement.hidden = none;
  $('[data-none]').textContent = none ? 'Nothing by that name yet. Ask your street for it instead.' : '';
}
$('[data-filter]').addEventListener('input', filter);
$('[data-show]').addEventListener('ui:change', e => { which = e.detail.value; filter(); });

// ---- the rest just answers ----
for (const button of doc.querySelectorAll('.ui-row-actions .ui-button:not([data-ui-dialog], [data-step])')) button.addEventListener('click', () => toast(`${button.textContent.trim()}: ${button.closest('.ui-row').querySelector('.ui-row-title').textContent}`));
doc.addEventListener('ui:change', e => {
  if (!e.target.matches('.ui-stepper')) return;
  const row = e.target.closest('.ui-row');
  row.querySelector('.ui-badge').textContent = e.detail.value ? `${e.detail.value} left` : 'None left';
  refresh(row.closest('[data-ui-fold]'));
});
$('[data-copy]').addEventListener('click', () => toast('Link copied', {tone: 'success'}));
for (const form of doc.querySelectorAll('form')) form.addEventListener('submit', e => { e.preventDefault(); toast('Saved', {tone: 'success'}); });

// ---- settings ----
const roomy = $('[data-roomy]');
const setRoomy = on => { roomy.checked = on; if (on) root.dataset.uiButtons = 'roomy'; else delete root.dataset.uiButtons; };
roomy.addEventListener('change', () => setRoomy(roomy.checked));
setRoomy(params.get('buttons') === 'roomy');
bindChoice($('[data-theme]'), {title: 'Theme', value: prefs.theme, options: [{value: 'auto', label: 'Same as device'}, {value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}], onChange: v => { prefs.theme = v; apply(prefs); save(prefs); }});

ready.then(() => { root.dataset.ready = ''; });
