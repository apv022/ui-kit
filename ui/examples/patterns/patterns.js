// Patterns catalog. Each example lives once, in a <template data-demo>: it is cloned into the page
// and its source is shown under it, so the code you copy is the code you see working.
import * as dialog from '../../js/dialog.js';
import * as segmented from '../../js/segmented.js';
import * as range from '../../js/range.js';
import * as choice from '../../js/choice.js';
import * as menu from '../../js/menu.js';
import * as fold from '../../js/fold.js';
import * as stepper from '../../js/stepper.js';
import * as tip from '../../js/tip.js';
import {init as initToasts, toast} from '../../js/toast.js';
import {load, apply, save} from '../../js/prefs.js';
import {choose, bindChoice} from '../../js/choice.js';
import {mountLyrics} from '../../js/lyrics.js';
import {artColor, setArtColor, applyScheme} from '../../js/art.js';
import {swipeable} from '../../js/swipe.js';
import {dismissTop} from '../../js/dismiss.js';
import {cover, banner, lrc} from '../demo-data.js';

const doc = document;
const $ = id => doc.getElementById(id);

// ---- render every example and show its source ----
function dedent(text) {
  const lines = text.replace(/^\s*\n/, '').replace(/\s+$/, '').split('\n');
  const pad = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^ */)[0].length));
  return lines.map(l => l.slice(pad)).join('\n');
}
for (const t of doc.querySelectorAll('template[data-demo]')) {
  const id = t.dataset.demo;
  const code = doc.querySelector(`code[data-code="${id}"]`);
  if (code) code.textContent = dedent(t.innerHTML).replace(/ data-(cover|banner)="[^"]*"/g, '');
  if (t.hasAttribute('data-code-only')) continue;
  const slot = doc.querySelector(`[data-slot="${id}"]`);
  if (!slot) continue;
  const frag = t.content.cloneNode(true);
  for (const img of frag.querySelectorAll('img[data-cover]')) img.src = cover(img.dataset.cover);
  for (const img of frag.querySelectorAll('img[data-banner]')) img.src = banner(img.dataset.banner);
  slot.append(frag);
}

// CSSOM is allowed under default-src 'self'; style="" is not.
for (const b of doc.querySelectorAll('.ui-mood[data-mood]')) b.style.setProperty('--ui-mood', b.dataset.mood);
const TILES = {teal: '#0f8b8d', orange: '#e8590c', green: '#2b8a3e'};
for (const el of doc.querySelectorAll('[data-pt-tile]')) el.style.setProperty('--ui-tile', TILES[el.dataset.ptTile]);

for (const mod of [dialog, segmented, range, choice, menu, stepper, fold, tip]) mod.init(doc);
initToasts(doc);
globalThis.uiDismissTop = () => dismissTop(doc);

// Compact navigation sheet gets a copy of the sidebar links.
const navCopy = doc.querySelector('[data-pt-nav-copy]');
for (const link of doc.querySelectorAll('[data-pt-nav] a')) { const a = link.cloneNode(true); a.setAttribute('data-ui-close', ''); navCopy.append(a); }

// ---- look and theme switches (?look= and ?theme= for screenshots) ----
const params = new URLSearchParams(location.search);
const prefs = load();
for (const key of ['look', 'theme']) if (params.has(key)) prefs[key] = params.get(key);
apply(prefs);
for (const [id, key] of [['pt-look', 'look'], ['pt-theme', 'theme']]) {
  const group = $(id);
  const btn = group.querySelector(`[value="${prefs[key]}"]`);
  if (btn) segmented.select(group, btn);
  group.addEventListener('ui:change', e => { prefs[key] = e.detail.value; apply(prefs); save(prefs); });
}

// ---- small demo behaviour ----
for (const b of doc.querySelectorAll('[data-pt-follow]')) b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Following' : 'Follow';
});
for (const t of doc.querySelectorAll('.pt-demo .ui-toggle')) t.addEventListener('click', () => t.setAttribute('aria-pressed', String(t.getAttribute('aria-pressed') !== 'true')));
for (const t of doc.querySelectorAll('.pt-demo .ui-tool-tile[aria-pressed]')) t.addEventListener('click', () => {
  for (const o of t.parentElement.querySelectorAll('[aria-pressed]')) if (o !== t) o.setAttribute('aria-pressed', 'false');
});

bindChoice($('pt-quality'), {
  title: 'Audio quality', value: 'auto',
  options: [{value: 'low', label: 'Low', hint: 'Saves data'}, {value: 'auto', label: 'Automatic'}, {value: 'high', label: 'High', hint: 'Best on Wi-Fi'}],
  onChange: v => toast(`Audio quality: ${v}`),
});
const xfade = $('pt-xfade');
xfade.addEventListener('input', () => { $('pt-xfade-out').textContent = `${xfade.value} s`; });

const out = $('pt-choice-out');
const sleepBtn = $('pt-sleep');
let sleep = '0';
sleepBtn.addEventListener('click', async () => {
  const v = await choose(sleepBtn, {title: 'Stop playing in', value: sleep, options: [
    {value: '0', label: 'Off'}, {value: '15', label: '15 minutes'}, {value: '30', label: '30 minutes'},
    {value: 'end', label: 'End of song', hint: 'Finishes what is playing'}]});
  if (v === null) return;
  sleep = v; out.textContent = v === '0' ? 'Sleep timer off.' : v === 'end' ? 'Stops at the end of the song.' : `Stops in ${v} minutes.`;
});
doc.addEventListener('ui:choice', e => { out.textContent = `Picked ${e.detail.value} from the markup menu.`; });

const play = $('pt-play');
play.addEventListener('click', () => {
  const paused = play.getAttribute('aria-label') === 'Play';
  play.setAttribute('aria-label', paused ? 'Pause' : 'Play');
  play.querySelector('use').setAttribute('href', `../../icons/sprite.svg#${paused ? 'pause' : 'play'}`);
});

// The demo panels take their colour from a cover, as the player does.
artColor(cover('harbor')).then(rgb => { for (const el of doc.querySelectorAll('.pt-art-demo, .ui-now-bar[data-preview]')) setArtColor(rgb, el); });
swipeable(doc.querySelector('#transport .pt-demo'), {onLeft: () => toast('Next song'), onRight: () => toast('Previous song')});

// Lyrics: loop through the song so the current line moves.
const lyrics = mountLyrics($('pt-lyrics'), lrc, {onSeek: s => { t0 = performance.now() - s * 1000; }});
let t0 = performance.now() - 9000;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
setInterval(() => { const t = ((performance.now() - t0) / 1000) % 60; lyrics.update(t); }, reduced ? 1000 : 250);
lyrics.update(9, true);

// Material You roles from a colour or a cover.
const roles = $('pt-roles');
const seed = $('pt-seed');
applyScheme(seed.value, roles);
seed.addEventListener('input', () => applyScheme(seed.value, roles));
for (const b of doc.querySelectorAll('[data-pt-seed-art]')) b.addEventListener('click', async () => {
  const rgb = await artColor(b.querySelector('img').src);
  seed.value = '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('');
  applyScheme(rgb, roles);
});

$('pt-toast').addEventListener('click', () => toast('Added to Liked songs', {action: {label: 'Undo', onAction: () => toast('Removed from Liked songs')}}));
