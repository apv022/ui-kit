// Media example: a listener app built only from kit classes and modules. The player is simulated
// (no audio) so the page runs anywhere; swap the timer for an <audio> element in a real app.
import * as dialog from '../../js/dialog.js';
import * as segmented from '../../js/segmented.js';
import {init as initToasts, toast} from '../../js/toast.js';
import {load, apply, save} from '../../js/prefs.js';
import {choose, bindChoice} from '../../js/choice.js';
import {bindRange} from '../../js/range.js';
import {swipeable} from '../../js/swipe.js';
import {parseLrc, mountLyrics} from '../../js/lyrics.js';
import {artColor, setArtColor, applyScheme} from '../../js/art.js';
import {dismissTop} from '../../js/dismiss.js';
import {cover, banner, artists, tracks, moods, lrc, fmt} from '../demo-data.js';

const doc = document, $ = id => doc.getElementById(id);
const q = new URLSearchParams(location.search);
const phone = () => matchMedia('(max-width: 47.99rem)').matches;
dialog.init(doc); segmented.init(doc); initToasts(doc);
globalThis.uiDismissTop = () => dismissTop(doc);

// ---- appearance ----
const prefs = load();
if (q.get('look')) prefs.look = q.get('look');
if (q.get('theme')) prefs.theme = q.get('theme');
apply(prefs);
const SEEDS = {indigo: '#5440d0', teal: '#0b6670', plum: '#7a3a8c', rust: '#a2401a', forest: '#2e6b2f', graphite: '#3c4350'};

// ---- player state ----
const S = {queue: [], cur: null, pos: 0, playing: false, shuffle: false, repeat: 'off', speed: 1, sleep: 0, liked: new Set(['t1', 't3', 't7']), history: [], from: 'Quick picks', panel: ''};

// ---- covers, made once per artist ----
const art = {};
const artOf = t => (art[t.artKey] ??= cover(t.artKey));
const lyrics = parseLrc(lrc);

// ---- rows and tiles from templates; text only through textContent ----
function row(t, {number} = {}) {
  const li = $('row-tpl').content.firstElementChild.cloneNode(true);
  li.dataset.id = t.id;
  li.querySelector('img').src = artOf(t);
  li.querySelector('.ui-media-title').textContent = t.title;
  li.querySelector('.ui-media-sub').textContent = t.artistName;
  li.querySelector('.ui-media-meta').textContent = fmt(t.dur);
  if (number) { const n = doc.createElement('span'); n.className = 'ui-media-num'; n.textContent = number; li.querySelector('.ui-media-main').prepend(n); }
  const tag = t.offline ? ['warning', 'Offline'] : t.host ? ['success', 'On device'] : null;
  if (t.offline) li.dataset.unavailable = '';
  if (tag) {
    const el = doc.createElement('span');
    el.className = 'ui-media-tag'; el.dataset.tone = tag[0]; el.textContent = tag[1];
    li.querySelector('.ui-media-sub').prepend(el);
  }
  li.querySelector('.ui-media-main').addEventListener('click', () => playTrack(t));
  const like = li.querySelector('.ui-toggle');
  like.setAttribute('aria-pressed', String(S.liked.has(t.id)));
  like.addEventListener('click', () => toggleLike(t.id));
  li.querySelector('.ui-icon-button').addEventListener('click', e => more(e.currentTarget, t));
  return li;
}
function tile(title, sub, img, onClick, round) {
  const el = $('tile-tpl').content.firstElementChild.cloneNode(true);
  el.querySelector('img').src = img;
  el.querySelector('.ui-tile-title').textContent = title;
  el.querySelector('.ui-tile-sub').textContent = sub;
  if (round) { el.dataset.shape = 'round'; el.querySelector('.ui-art-play').remove(); }
  el.querySelector('.ui-tile-main').addEventListener('click', onClick);
  return el;
}
async function more(btn, t) {
  const v = await choose(btn, {title: t.title, options: [
    {value: 'next', label: 'Play next'}, {value: 'queue', label: 'Add to Up next'},
    {value: 'radio', label: 'Start radio', hint: 'Similar tracks from your library'}, {value: 'artist', label: 'Go to artist'}]});
  if (v === 'artist') location.hash = '#artist/' + t.artist;
  else if (v === 'next') { S.queue.splice(S.queue.indexOf(S.cur) + 1, 0, t); renderQueue(); toast('Plays next'); }
  else if (v === 'queue') { S.queue.push(t); renderQueue(); toast('Added to Up next'); }
  else if (v === 'radio') toast('Radio started from ' + t.title);
}

// ---- home ----
for (const t of tracks.slice(0, 12)) $('quickpicks').append(row(t));
for (const t of tracks.slice(0, 8)) $('again').append(tile(t.title, t.artistName, artOf(t), () => playTrack(t)));
for (const [name, color] of moods) {
  const b = doc.createElement('button'); b.type = 'button'; b.className = 'ui-mood'; b.textContent = name;
  b.style.setProperty('--ui-mood', color);
  b.addEventListener('click', () => toast(name + ' mix coming up'));
  $('moods').append(b);
}
for (const a of artists) $('artists').append(tile(a.name, a.followers + ' followers', cover(a.id), () => { location.hash = '#artist/' + a.id; }, true));
const hour = new Date().getHours();
$('home-title').textContent = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

// ---- search ----
let filter = 'all';
function renderSearch() {
  const term = $('q').value.trim().toLowerCase();
  const box = $('results'); box.replaceChildren();
  const hits = tracks.filter(t => (!term || (t.title + ' ' + t.artistName).toLowerCase().includes(term)) && (filter !== 'downloads' || t.host));
  const people = artists.filter(a => !term || a.name.toLowerCase().includes(term));
  if (!hits.length && !people.length) {
    const e = doc.createElement('div'); e.className = 'ui-empty';
    const h = doc.createElement('h2'); h.textContent = 'Nothing found'; const p = doc.createElement('p'); p.textContent = 'Try another word, or check the spelling.';
    e.append(h, p); box.append(e); return;
  }
  if (filter === 'all' && term && (people[0] || hits[0])) {
    const top = doc.createElement('div'); top.className = 'top-result';
    const a = people[0], t = a ? null : hits[0];
    const pic = doc.createElement('span'); pic.className = 'ui-art'; pic.dataset.size = 'xl'; if (a) pic.dataset.shape = 'round';
    const img = doc.createElement('img'); img.alt = ''; img.src = a ? cover(a.id) : artOf(t); pic.append(img);
    const txt = doc.createElement('div');
    const ey = doc.createElement('p'); ey.className = 'ui-eyebrow'; ey.textContent = a ? 'Artist' : 'Track';
    const h = doc.createElement('h3'); h.textContent = a ? a.name : t.title;
    const go = doc.createElement('button'); go.type = 'button'; go.className = 'ui-button'; go.dataset.variant = 'primary';
    go.textContent = a ? 'Open' : 'Play';
    go.addEventListener('click', () => a ? (location.hash = '#artist/' + a.id) : playTrack(t));
    txt.append(ey, h, go); top.append(pic, txt); box.append(top);
  }
  if (filter !== 'artists' && hits.length) {
    const shelf = doc.createElement('div'); shelf.className = 'ui-shelf';
    const head = doc.createElement('div'); head.className = 'ui-shelf-head'; const h = doc.createElement('h2'); h.textContent = 'Tracks'; head.append(h);
    const list = doc.createElement('ul'); list.className = 'ui-media-list';
    for (const t of hits.slice(0, 8)) list.append(row(t));
    shelf.append(head, list); box.append(shelf);
  }
  if ((filter === 'all' || filter === 'artists') && people.length) {
    const shelf = doc.createElement('div'); shelf.className = 'ui-shelf';
    const head = doc.createElement('div'); head.className = 'ui-shelf-head'; const h = doc.createElement('h2'); h.textContent = 'Artists'; head.append(h);
    const sc = doc.createElement('div'); sc.className = 'ui-scroller';
    for (const a of people) sc.append(tile(a.name, 'Artist', cover(a.id), () => { location.hash = '#artist/' + a.id; }, true));
    shelf.append(head, sc); box.append(shelf);
  }
}
$('q').addEventListener('input', renderSearch);
$('search-form').addEventListener('submit', e => e.preventDefault());
$('search-filter').addEventListener('ui:change', e => { filter = e.detail.value; renderSearch(); });
renderSearch();

// ---- library ----
let libTab = 'saved';
function renderLibrary() {
  const list = $('library-list'); list.replaceChildren();
  const pick = {saved: tracks, liked: tracks.filter(t => S.liked.has(t.id)), downloads: tracks.filter(t => t.host), history: [...S.history].reverse()}[libTab];
  if (!pick.length) {
    const e = doc.createElement('li'); e.className = 'ui-empty';
    const h = doc.createElement('h2'); h.textContent = libTab === 'liked' ? 'No liked tracks yet' : 'Nothing here yet';
    const p = doc.createElement('p'); p.textContent = libTab === 'liked' ? 'Tap the heart on anything you play.' : 'What you play shows up here.';
    e.append(h, p); list.append(e); return;
  }
  pick.forEach((t, i) => list.append(row(t, {number: i + 1})));
  markCurrent();
}
$('library-tabs').addEventListener('ui:change', e => { libTab = e.detail.value; renderLibrary(); });

// ---- artist page ----
function renderArtist(id) {
  const a = artists.find(x => x.id === id) || artists[0];
  const sec = $('artist'); sec.replaceChildren();
  const head = doc.createElement('header'); head.className = 'ui-cover-header';
  const img = doc.createElement('img'); img.alt = ''; img.src = banner(a.id);
  const wrap = doc.createElement('div');
  const ey = doc.createElement('p'); ey.className = 'ui-eyebrow'; ey.textContent = 'Artist';
  const h = doc.createElement('h1'); h.textContent = a.name;
  const meta = doc.createElement('p'); meta.className = 'artist-meta'; meta.textContent = a.followers + ' followers · ' + a.bio;
  wrap.append(ey, h, meta); head.append(img, wrap);
  const acts = doc.createElement('div'); acts.className = 'ui-actions artist-actions';
  const play = doc.createElement('button'); play.type = 'button'; play.className = 'ui-button'; play.dataset.variant = 'primary'; play.dataset.size = 'lg'; play.textContent = 'Play';
  const mine = tracks.filter(t => t.artist === a.id);
  play.addEventListener('click', () => playList(mine, 0, a.name));
  const follow = doc.createElement('button'); follow.type = 'button'; follow.className = 'ui-button'; follow.dataset.variant = 'outline'; follow.dataset.size = 'lg'; follow.textContent = 'Follow';
  follow.setAttribute('aria-pressed', 'false');
  follow.addEventListener('click', () => { const on = follow.getAttribute('aria-pressed') !== 'true'; follow.setAttribute('aria-pressed', String(on)); follow.textContent = on ? 'Following' : 'Follow'; });
  acts.append(play, follow);
  const shelf = doc.createElement('div'); shelf.className = 'ui-shelf';
  const sh = doc.createElement('div'); sh.className = 'ui-shelf-head'; const h2 = doc.createElement('h2'); h2.textContent = 'Popular'; sh.append(h2);
  const list = doc.createElement('ul'); list.className = 'ui-media-list';
  mine.forEach((t, i) => list.append(row(t, {number: i + 1})));
  shelf.append(sh, list);
  sec.append(head, acts, shelf);
  artColor(img.src).then(rgb => setArtColor(rgb, sec));
  markCurrent();
}

// ---- routing ----
function route() {
  const [view, arg] = (location.hash.slice(1) || 'home').split('/');
  if (view === 'settings') { openSettings(); history.replaceState(null, '', '#home'); return route(); }
  const name = ['home', 'search', 'library', 'artist'].includes(view) ? view : 'home';
  for (const v of doc.querySelectorAll('[data-view]')) v.hidden = v.id !== name;
  if (name === 'artist') renderArtist(arg);
  if (name === 'library') renderLibrary();
  for (const a of doc.querySelectorAll('[data-nav] a')) {
    if (a.getAttribute('href') === '#' + (name === 'artist' ? 'search' : name)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

// ---- the player (simulated) ----
const bar = $('now-bar'), player = $('player'), shell = $('shell');
const seeks = [...doc.querySelectorAll('[data-seek]')].map(s => ({s, fill: bindRange(s)}));
const lyricViews = [mountLyrics($('aside-lyrics'), lyrics, {onSeek: seekTo}), mountLyrics($('player-lyrics'), lyrics, {onSeek: seekTo})];

function playList(list, i, from = 'Quick picks') {
  S.queue = list.filter(t => !t.offline); S.from = from;
  const t = list[i]?.offline ? S.queue[0] : list[i];
  start(t);
}
function playTrack(t) {
  if (t.offline) { toast(t.title + ' is offline right now'); return; }
  if (!S.queue.includes(t)) { S.queue = tracks.filter(x => !x.offline); S.from = 'Your library'; }
  start(t);
}
function start(t) {
  S.cur = t; S.pos = 0; S.playing = true;
  S.history = S.history.filter(x => x !== t); S.history.push(t);
  render(); renderQueue();
}
function step(d) {
  if (!S.cur) { playList(tracks, 0); return; }
  let i = S.queue.indexOf(S.cur);
  i = S.shuffle && d > 0 ? Math.floor(Math.random() * S.queue.length) : (i + d + S.queue.length) % S.queue.length;
  start(S.queue[i]);
}
function seekTo(t) { if (S.cur) { S.pos = Math.min(t, S.cur.dur - 1); progress(); } }
function toggleLike(id) {
  if (S.liked.has(id)) S.liked.delete(id); else S.liked.add(id);
  for (const li of doc.querySelectorAll(`.ui-media-row[data-id="${id}"] .ui-toggle`)) li.setAttribute('aria-pressed', String(S.liked.has(id)));
  render();
}
let shown = '';
async function render() {
  const t = S.cur;
  bar.hidden = !t;
  for (const b of doc.querySelectorAll('[data-play]')) {
    b.querySelector('use').setAttribute('href', '../../icons/sprite.svg#' + (S.playing ? 'pause' : 'play'));
    b.setAttribute('aria-label', S.playing ? 'Pause' : 'Play');
  }
  for (const b of doc.querySelectorAll('[data-shuffle]')) b.setAttribute('aria-pressed', String(S.shuffle));
  for (const b of doc.querySelectorAll('[data-repeat]')) {
    b.setAttribute('aria-pressed', String(S.repeat !== 'off')); b.setAttribute('aria-label', 'Repeat: ' + S.repeat);
    b.querySelector('.ui-mark').hidden = S.repeat !== 'one';
  }
  if (!t) return;
  for (const b of doc.querySelectorAll('[data-like]')) b.setAttribute('aria-pressed', String(S.liked.has(t.id)));
  for (const el of doc.querySelectorAll('[data-f="title"]')) el.textContent = t.title;
  for (const el of doc.querySelectorAll('[data-f="artist"]')) el.textContent = t.artistName;
  $('player-from').textContent = S.from;
  for (const box of [$('now-art'), $('player-art')]) { const img = box.querySelector('img'); img.src = artOf(t); img.hidden = false; }
  $('queue-count').textContent = String(Math.max(0, S.queue.length - S.queue.indexOf(t) - 1) || '');
  markCurrent(); progress();
  if (shown !== t.artKey) {
    shown = t.artKey;
    const rgb = await artColor(artOf(t));
    setArtColor(rgb);
    if ($('dynamic').checked) applyScheme(rgb); else applyScheme(SEEDS[prefs.accent] || SEEDS.indigo);
  }
}
function markCurrent() {
  for (const li of doc.querySelectorAll('.ui-media-row')) {
    const on = S.cur && li.dataset.id === S.cur.id;
    if (on) { li.setAttribute('aria-current', 'true'); li.toggleAttribute('data-playing', S.playing); } else { li.removeAttribute('aria-current'); li.removeAttribute('data-playing'); }
  }
}
function progress() {
  const t = S.cur; if (!t) return;
  for (const {s, fill} of seeks) if (doc.activeElement !== s) { s.value = String(Math.round(S.pos / t.dur * 1000)); s.setAttribute('aria-valuetext', fmt(S.pos)); fill(); }
  for (const el of doc.querySelectorAll('[data-t="cur"]')) el.textContent = fmt(S.pos);
  for (const el of doc.querySelectorAll('[data-t="dur"]')) el.textContent = fmt(t.dur);
  bar.style.setProperty('--ui-progress', (S.pos / t.dur * 100).toFixed(2) + '%');
  for (const ly of lyricViews) ly.update(S.pos);
}
function renderQueue() {
  for (const id of ['aside-queue', 'player-queue']) {
    const list = $(id); list.replaceChildren();
    const at = Math.max(0, S.queue.indexOf(S.cur));
    for (const t of S.queue.slice(at, at + 20)) list.append(row(t));
  }
  markCurrent();
}
setInterval(() => {
  if (!S.playing || !S.cur) return;
  S.pos += .25 * S.speed;
  if (S.pos >= S.cur.dur) {
    if (S.sleep === 'end') { S.playing = false; S.pos = 0; setSleep(0); toast('Sleep timer: stopped at the end'); render(); return; }
    if (S.repeat === 'one') S.pos = 0; else step(1);
  }
  progress();
}, 250);

doc.addEventListener('click', e => {
  const b = e.target.closest('[data-play], [data-step], [data-shuffle], [data-repeat], [data-like], [data-play-all], [data-shuffle-all], [data-open-player], [data-close-player], [data-go-artist], [data-open-settings]');
  if (!b) return;
  if (b.matches('[data-play]')) { if (!S.cur) step(1); else { S.playing = !S.playing; render(); } }
  else if (b.matches('[data-step]')) { if (Number(b.dataset.step) < 0 && S.pos > 3) seekTo(0); else step(Number(b.dataset.step)); }
  else if (b.matches('[data-shuffle]')) { S.shuffle = !S.shuffle; render(); }
  else if (b.matches('[data-repeat]')) { S.repeat = {off: 'all', all: 'one', one: 'off'}[S.repeat]; render(); }
  else if (b.matches('[data-like]')) { if (S.cur) toggleLike(S.cur.id); }
  else if (b.matches('[data-play-all]')) playList(tracks, 0, b.closest('#library') ? 'Library' : 'Quick picks');
  else if (b.matches('[data-shuffle-all]')) { S.shuffle = true; playList(tracks, Math.floor(Math.random() * tracks.length), 'Library'); }
  else if (b.matches('[data-open-player]')) openPlayer();
  else if (b.matches('[data-close-player]')) player.close();
  else if (b.matches('[data-go-artist]')) { player.close(); location.hash = '#artist/' + S.cur.artist; }
  else if (b.matches('[data-open-settings]')) { e.preventDefault(); openSettings(b); }
});
for (const {s} of seeks) s.addEventListener('input', () => { if (S.cur) { S.pos = Number(s.value) / 1000 * S.cur.dur; progress(); } });

// now bar: tap (phone) or the art (desktop) opens the player; swipe sideways to skip
swipeable($('now-lead'), {onLeft: () => step(1), onRight: () => step(-1), onTap: e => { if (phone() && !e.target.closest('[data-like]')) openPlayer(); }});
$('now-art').addEventListener('click', () => { if (!phone()) openPlayer(); });

// panels: the aside on wide screens, a panel in the full-screen player on phones
function showAside(name) {
  const open = shell.hasAttribute('data-aside-open') && S.panel === name;
  S.panel = open ? '' : name;
  shell.toggleAttribute('data-aside-open', !open);
  if (!open) segmented.select($('aside-tabs'), $('aside-tabs').querySelector(`[value="${name}"]`));
  syncPanelButtons();
}
function syncPanelButtons() {
  const on = shell.hasAttribute('data-aside-open');
  for (const b of doc.querySelectorAll('.ui-now-trail [data-panel]')) b.setAttribute('aria-pressed', String(on && S.panel === b.dataset.panel));
}
$('aside-tabs').addEventListener('ui:change', e => {
  S.panel = e.detail.value;
  $('aside-queue').hidden = S.panel !== 'queue'; $('aside-lyrics').hidden = S.panel !== 'lyrics';
  syncPanelButtons();
  requestAnimationFrame(() => lyricViews[0].update(S.pos, true));
});
$('aside-close').addEventListener('click', () => { shell.removeAttribute('data-aside-open'); syncPanelButtons(); });
for (const b of doc.querySelectorAll('.ui-now-trail [data-panel]')) b.addEventListener('click', () => phone() ? openPlayer(b.dataset.panel) : showAside(b.dataset.panel));

function openPlayer(panel = '') {
  if (!S.cur) step(1);
  playerPanel(panel);
  if (!player.open) player.showModal();
}
function playerPanel(name) {
  $('player-panel').hidden = !name; $('player-art').hidden = !!name;
  $('player-queue').hidden = name !== 'queue'; $('player-lyrics').hidden = name !== 'lyrics';
  for (const b of doc.querySelectorAll('[data-ppanel]')) b.setAttribute('aria-pressed', String(b.dataset.ppanel === name));
  progress();
  requestAnimationFrame(() => lyricViews[1].update(S.pos, true));
}
for (const b of doc.querySelectorAll('[data-ppanel]')) b.addEventListener('click', () => playerPanel(b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.ppanel));
swipeable($('player-stage'), {onDown: () => player.close(), onLeft: () => step(1), onRight: () => step(-1)});
swipeable($('player-head'), {onDown: () => player.close()});
$('player-more').addEventListener('click', e => { if (S.cur) more(e.currentTarget, S.cur); });

// tool tiles: sleep and speed open a checkmark menu and show the value
const speedOptions = [0.5, 0.75, 1, 1.25, 1.5, 2].map(v => ({value: v, label: v === 1 ? 'Normal' : v + '×', short: v + '×'}));
function setSleep(v) {
  S.sleep = v;
  $('tile-sleep').toggleAttribute('data-active', v !== 0);
  $('tile-sleep').querySelector('span').textContent = v === 0 ? 'Sleep' : v === 'end' ? 'End of track' : v + ' min';
}
$('tile-sleep').addEventListener('click', async () => {
  const v = await choose($('tile-sleep'), {title: 'Sleep timer', value: S.sleep, options: [
    {value: 0, label: 'Off'}, {value: 15, label: '15 minutes'}, {value: 30, label: '30 minutes'}, {value: 60, label: '1 hour'},
    {value: 'end', label: 'End of track', hint: 'Stops when this one finishes'}]});
  if (v !== null) setSleep(v);
});
function setSpeed(v) { S.speed = v; $('tile-speed').querySelector('span').textContent = v + '×'; speedRow.set(v); }
$('tile-speed').addEventListener('click', async () => {
  const v = await choose($('tile-speed'), {title: 'Playback speed', value: S.speed, options: speedOptions});
  if (v !== null) setSpeed(v);
});

// ---- settings ----
const settings = $('settings');
function openSettings(opener) { if (!settings.open) dialog.open(settings, opener instanceof Element ? opener : doc.activeElement); }
const look = $('look');
segmented.select(look, look.querySelector(`[value="${prefs.look}"]`) || look.firstElementChild);
look.addEventListener('ui:change', e => { prefs.look = e.detail.value; apply(prefs); save(prefs); });
bindChoice($('set-theme'), {value: prefs.theme, options: [{value: 'auto', label: 'Match device'}, {value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}],
  onChange: v => { prefs.theme = v; apply(prefs); save(prefs); }});
for (const [name, hex] of Object.entries(SEEDS)) {
  const b = doc.createElement('button'); b.type = 'button'; b.className = 'ui-swatch'; b.setAttribute('aria-label', name[0].toUpperCase() + name.slice(1));
  b.style.setProperty('--ui-swatch', hex);
  b.setAttribute('aria-pressed', String(prefs.accent === name));
  b.addEventListener('click', () => {
    prefs.accent = name; apply(prefs); save(prefs);
    for (const x of $('accents').children) x.setAttribute('aria-pressed', String(x === b));
    if (!$('dynamic').checked) applyScheme(hex);
  });
  $('accents').append(b);
}
$('dynamic').addEventListener('change', async () => {
  if ($('dynamic').checked && S.cur) applyScheme(await artColor(artOf(S.cur))); else applyScheme(SEEDS[prefs.accent] || SEEDS.indigo);
});
const speedRow = bindChoice($('set-speed'), {value: 1, options: speedOptions, onChange: v => setSpeed(v)});
bindChoice($('set-quality'), {value: 'auto', options: [
  {value: 'auto', label: 'Automatic', hint: 'The best your connection keeps up with'},
  {value: 'high', label: 'High', hint: 'Lossless when the artist offers it'},
  {value: 'saver', label: 'Data saver', hint: 'Smaller files, quicker to start'}]});
$('xfade').addEventListener('input', () => { $('xfade-out').value = $('xfade').value + ' s'; });
bindRange($('xfade'));
$('clear-history').addEventListener('click', async () => {
  if (await dialog.confirm({title: 'Clear listening history?', body: 'Your history on this device is removed. Liked tracks stay.', confirmLabel: 'Clear history', tone: 'danger'})) {
    S.history = []; toast('Listening history cleared'); if (libTab === 'history') renderLibrary();
  }
});

// ---- start (query parameters let screenshots and tests open a known state) ----
if (q.get('view')) location.hash = '#' + q.get('view');
route();
if (q.get('play')) { playList(tracks, Number(q.get('play')) || 0); S.pos = Number(q.get('at') || 64); if (q.get('paused')) S.playing = false; render(); }
if (q.get('open') === 'player') openPlayer();
if (q.get('open') === 'lyrics') openPlayer('lyrics');
if (q.get('open') === 'queue') openPlayer('queue');
if (q.get('open') === 'aside') showAside(q.get('panel') || 'queue');
if (q.get('open') === 'settings') openSettings();
