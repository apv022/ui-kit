// Compact buttons, icon buttons and the page patterns (1.2): sizes under a mouse and a finger, rows that fold,
// tips, steppers, and the tool shed example in every size, look and theme. Development only.
//   cd tools/qa && npm ci && node compact.mjs [--shots DIR]
import {mkdir, readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {serve, launch, sleep, Results} from './lib.mjs';

const args = process.argv.slice(2);
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
if (shots) await mkdir(shots, {recursive: true});
const AXE = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const r = new Results();
const {server, origin} = await serve();
const browser = await launch();
const SHED = '/ui/examples/compact/', VIEWS = ['mine', 'all', 'add', 'loan', 'settings'];

async function page(path, {width = 1440, height = 900, touch = false, scheme = 'light'} = {}) {
  const p = await browser.newPage();
  p.problems = [];
  p.on('console', m => { if (m.type() === 'error') p.problems.push(m.text()); });
  p.on('pageerror', e => p.problems.push(e.message));
  p.on('requestfailed', q => p.problems.push(`failed ${q.url()}`));
  await p.evaluateOnNewDocument(() => { try { localStorage.removeItem('ui-prefs'); } catch {} });
  await p.setViewport({width, height, deviceScaleFactor: touch ? 2 : 1, isMobile: touch, hasTouch: touch});
  await p.emulateMediaFeatures([{name: 'prefers-color-scheme', value: scheme}]);
  await p.goto(origin + path, {waitUntil: 'load'});
  if (path.startsWith(SHED)) await p.waitForSelector('html[data-ready]');
  await sleep(200);
  return p;
}
const done = async (p, label) => { r.check(`no errors: ${label}`, !p.problems.length, p.problems.join(' | ')); await p.close(); };
/** Run jobs a few at a time: headless pages in the background still lay out and paint. */
async function pool(jobs, size = 4) { const q = [...jobs]; await Promise.all(Array.from({length: size}, async () => { for (let j; (j = q.shift());) await j(); })); }
const spill = p => p.evaluate(() => {
  const cw = document.documentElement.clientWidth;
  const bad = [...document.querySelectorAll('body *')].filter(e => {
    if (e.closest('[popover], dialog:not([open]), .ui-skip, [hidden], .ui-visually-hidden, pre, .ui-chips, .ui-scroller, .ui-button-label')) return false;
    const b = e.getBoundingClientRect();
    return b.width && (b.right > cw + 1 || b.left < -1 || (e.matches('.ui-button') && e.scrollWidth > e.clientWidth + 1));
  });
  return {scroll: document.documentElement.scrollWidth - cw, bad: bad.slice(0, 4).map(e => e.outerHTML.slice(0, 90))};
});

// ---------- 1. sizes ----------
async function sizes(p) {
  return p.evaluate(() => {
    const box = document.createElement('div');
    document.querySelector('main').append(box);
    const mk = (cls, size) => { const b = document.createElement('button'); b.className = `ui-button ${cls}`; b.setAttribute('aria-label', 'x'); if (size) b.dataset.size = size; if (!cls) b.textContent = 'Edit it'; box.append(b); const c = getComputedStyle(b); const o = [Math.round(b.offsetWidth), Math.round(b.offsetHeight), parseFloat(c.fontSize), parseFloat(c.paddingInlineStart)]; return o; };
    const o = {};
    for (const s of ['', 'sm', 'md', 'lg']) { o[s || 'default'] = mk('', s); o[`icon ${s || 'default'}`] = mk('ui-icon-button', s); }
    box.style.display = 'grid'; box.style.inlineSize = '600px';
    o.inGrid = mk('', '')[0];
    box.remove();
    return o;
  });
}
{
  const p = await page('/ui/examples/');
  const s = await sizes(p);
  r.check('mouse: a plain button is 40 px high with 14 px type', s.default[1] === 40 && s.default[2] === 14, JSON.stringify(s));
  r.check('mouse: icon buttons are round at every size', ['default', 'sm', 'md', 'lg'].every(k => s[`icon ${k}`][0] === s[`icon ${k}`][1] && s[`icon ${k}`][1] === s[k][1]), JSON.stringify(s));
  r.check('mouse: sm 32, md 44, lg 52', s.sm[1] === 32 && s.md[1] === 44 && s.lg[1] === 52, JSON.stringify(s));
  r.check('a button in a grid is as wide as its words', s.inGrid === s.default[0], `${s.inGrid} in a 600 px grid`);
  await p.evaluate(() => { document.documentElement.dataset.uiButtons = 'roomy'; });
  const roomy = await sizes(p);
  r.check('roomy: the 1.1 sizes come back (44/16/24, sm 32/14/16, lg 52/18/32)', String(roomy.default.slice(1)) === '44,16,24' && String(roomy.sm.slice(1)) === '32,14,16' && String(roomy.lg.slice(1)) === '52,18,32' && roomy.inGrid === 600, JSON.stringify(roomy));
  await p.evaluate(() => { delete document.documentElement.dataset.uiButtons; document.documentElement.dataset.uiDensity = 'compact'; });
  const dense = await sizes(p);
  r.check('compact density: buttons are 32 px like the fields', dense.default[1] === 32 && dense.md[1] === 32, JSON.stringify(dense));
  await done(p, 'gallery sizes');
  const t = await page('/ui/examples/', {width: 390, height: 844, touch: true});
  const finger = await sizes(t);
  r.check('touch: no button is under 44 by 44 px, sm and icons included', Object.entries(finger).every(([k, v]) => k === 'inGrid' || (v[0] >= 44 && v[1] >= 44)), JSON.stringify(finger));
  await t.evaluate(() => { document.documentElement.dataset.uiDensity = 'compact'; });
  r.check('touch: compact density stays at 44 px', (await sizes(t)).default[1] === 44);
  await done(t, 'gallery sizes, touch');
}

// ---------- 2. the example, every view and width ----------
const jobs = [];
for (const [width, height, touch] of [[320, 640, true], [390, 844, true], [768, 1024, true], [1024, 768, false], [1440, 900, false], [1920, 1080, false]]) for (const scheme of ['light', 'dark']) jobs.push(async () => {
  const p = await page(SHED, {width, height, touch, scheme});
  for (const view of VIEWS) {
    await p.evaluate(v => { location.hash = `#${v}`; }, view); await sleep(200);
    const label = `${view} ${width} ${scheme}`;
    const o = await spill(p);
    r.check(`fits: ${label}`, o.scroll <= 0 && !o.bad.length, JSON.stringify(o));
    const m = await p.evaluate(() => {
      const vis = e => e.offsetWidth > 1 && !e.closest('[hidden]');
      const main = document.querySelector('main'), v = document.querySelector('[data-view]:not([hidden])');
      const buttons = [...document.querySelectorAll('.ui-button, .ui-tabbar a, .ui-segmented button, .ui-fold summary')].filter(vis);
      const cs = getComputedStyle(main);
      return {
        small: buttons.map(b => [b.textContent.trim() || b.ariaLabel, Math.round(b.offsetWidth), Math.round(b.offsetHeight)]).filter(b => b[2] < 38),
        wide: buttons.filter(b => b.matches('.ui-button:not([data-block])') && b.offsetWidth > 260).map(b => b.textContent.trim()),
        nameless: buttons.filter(b => !(b.textContent.trim() || b.getAttribute('aria-label'))).length,
        used: v.getBoundingClientRect().width / Math.min(1456, main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)),
      };
    });
    if (touch) r.check(`touch targets: ${label}`, !m.small.length, JSON.stringify(m.small));
    r.check(`only a block button is wide, every button has a name: ${label}`, !m.wide.length && !m.nameless, JSON.stringify(m));
    if (width >= 1024) r.check(`uses the room it has: ${label}`, m.used > .98, m.used.toFixed(2));
    if (width === 390 || width === 1440) {
      await p.evaluate(AXE);
      const v = await p.evaluate(async () => (await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']}})).violations.map(x => `${x.id}: ${x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')}`));
      r.check(`axe: ${label}`, !v.length, v.join(' | '));
    }
    if (shots) await p.screenshot({path: `${shots}/${view}-${width}-${scheme}.png`});
  }
  await done(p, `shed ${width} ${scheme}`);
});
for (const look of ['glass', 'material']) for (const [width, touch] of [[390, true], [1440, false]]) jobs.push(async () => {
  const p = await page(`${SHED}?look=${look}`, {width, touch, scheme: 'dark'});
  for (const view of VIEWS) { await p.evaluate(v => { location.hash = `#${v}`; }, view); await sleep(150); const o = await spill(p); r.check(`fits: ${view} ${width} ${look}`, o.scroll <= 0 && !o.bad.length, JSON.stringify(o)); if (shots) await p.screenshot({path: `${shots}/${view}-${width}-${look}.png`}); }
  await done(p, `shed ${look} ${width}`);
});
// Text at twice the size, on a small phone.
jobs.push(async () => {
  const p = await page(SHED, {width: 320, height: 640, touch: true});
  await p.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await sleep(200);
  for (const view of VIEWS) { await p.evaluate(v => { location.hash = `#${v}`; }, view); await sleep(150); const o = await spill(p); r.check(`fits: ${view} 320 at 200% text`, o.scroll <= 0 && !o.bad.length, JSON.stringify(o)); }
  await done(p, 'shed 200% text');
});
// Right to left.
jobs.push(async () => {
  const p = await page(SHED, {width: 1024});
  await p.evaluate(() => { document.documentElement.dir = 'rtl'; }); await sleep(200);
  const o = await spill(p);
  r.check('fits: mine 1024 right to left', o.scroll <= 0 && !o.bad.length, JSON.stringify(o));
  await done(p, 'shed rtl');
});

// ---------- 3. rows that fold ----------
jobs.push(async () => {
  const p = await page(SHED, {width: 1440});
  const list = '[data-view="mine"] [data-ui-fold]';
  const look = () => p.evaluate(sel => {
    const l = document.querySelector(sel);
    return {folded: 'folded' in l.dataset, rows: [...l.querySelectorAll('.ui-row-actions')].map(b => [...b.children].filter(e => e.offsetWidth).map(e => e.ariaLabel || e.textContent.trim())), high: [...l.children].map(li => li.offsetHeight)};
  }, list);
  let s = await look();
  r.check('fold: with room, every action is in line and a row is one line', !s.folded && s.rows[0].join() === 'Take back,Edit,Copy,Take off the list' && Math.max(...s.high) < 90, JSON.stringify(s));
  await p.focus(`${list} li:first-child .ui-button[data-variant="outline"]`);
  await p.setViewport({width: 820, height: 900}); await sleep(250);
  s = await look();
  r.check('fold: too tight, all rows fold together and keep the filled button', s.folded && s.rows.every(x => x.at(-1).startsWith('More for')) && s.rows[0].length === 2 && s.rows[0][0] === 'Take back', JSON.stringify(s));
  const active = () => p.evaluate(() => document.activeElement?.ariaLabel || document.activeElement?.textContent.trim().slice(0, 40));
  r.check('fold: focus on a button that folds moves to More', (await active()) === 'More for Cordless drill', await active());
  await p.keyboard.press('ArrowDown'); await sleep(120);
  const items = await p.evaluate(() => [...document.querySelectorAll('.ui-menu:popover-open [role="menuitem"]')].map(i => [i.textContent, i.dataset.tone ?? '']));
  r.check('fold: Down opens the menu with the folded actions, delete in red', JSON.stringify(items) === '[["Edit",""],["Copy",""],["Take off the list","danger"]]', JSON.stringify(items));
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await sleep(150);
  const said = await p.evaluate(() => document.querySelector('.ui-toast')?.textContent);
  r.check('fold: a menu item presses the real button', said?.startsWith('Copy: Cordless drill'), said);
  r.check('fold: focus comes back to More', (await active()) === 'More for Cordless drill', await active());
  await p.keyboard.press('Enter'); await sleep(100); await p.keyboard.press('End'); await p.keyboard.press('Enter'); await sleep(250);
  r.check('fold: an item that opens a dialog opens it, on the safe button', (await active()) === 'Keep it', await active());
  await p.keyboard.press('Escape'); await sleep(200);
  r.check('fold: closing that dialog gives focus back to More', (await active()) === 'More for Cordless drill', await active());
  await p.setViewport({width: 1440, height: 900}); await sleep(250);
  s = await look();
  r.check('fold: room again, the buttons are back and focus is still in the row', !s.folded && s.rows[0].length === 4 && (await active()) === 'Take back', JSON.stringify(s) + await active());
  // Rows added later, and a list that is hidden at first.
  await p.setViewport({width: 820, height: 900}); await sleep(200);
  await p.evaluate(sel => { const l = document.querySelector(sel); const li = l.children[1].cloneNode(true); for (const e of li.querySelectorAll('[data-ui-menu], .ui-menu')) e.remove(); for (const e of li.querySelectorAll('[data-ui-folded]')) { e.hidden = false; delete e.dataset.uiFolded; } li.querySelector('.ui-row-title').textContent = 'New one'; l.append(li); }, list); await sleep(150);
  s = await look();
  r.check('fold: a row added later folds too', s.rows.length === 4 && s.rows[3].at(-1) === 'More for New one', JSON.stringify(s.rows[3]));
  await p.evaluate(() => { location.hash = '#all'; }); await sleep(250);
  await p.setViewport({width: 1440, height: 900}); await sleep(200);
  const always = await p.evaluate(() => { const l = document.querySelector('[data-ui-fold="always"]'); return {folded: 'folded' in l.dataset, n: l.querySelectorAll('[data-ui-menu]:not([hidden])').length, rows: l.children.length}; });
  r.check('fold: "always" folds a long list at any width, also one that began hidden', always.folded && always.n === always.rows, JSON.stringify(always));
  await done(p, 'fold');
});
// Without JavaScript the actions wrap and stay usable.
jobs.push(async () => {
  const p = await browser.newPage(); await p.setJavaScriptEnabled(false); await p.setViewport({width: 390, height: 844});
  await p.goto(origin + SHED); const html = await p.$$eval('[data-view="mine"] .ui-row-actions .ui-button', b => b.filter(x => x.offsetWidth).length).catch(() => -1);
  r.check('without JavaScript every action is still there', html === 14, String(html)); await p.close();
});

// ---------- 4. tips ----------
jobs.push(async () => {
  const p = await page('/ui/examples/patterns/', {width: 1280});
  await p.bringToFront();
  await p.evaluate(() => document.getElementById('icon-buttons').scrollIntoView()); await sleep(200);
  const tip = () => p.evaluate(() => { const t = document.querySelector('.ui-tooltip:popover-open'); return t && {text: t.textContent, hidden: t.getAttribute('aria-hidden'), box: t.getBoundingClientRect().toJSON()}; });
  const sel = n => `[data-slot="icon-buttons"] .ui-button:nth-child(${n})`;
  await p.hover(sel(1)); await sleep(150);
  r.check('tip: nothing while the pointer only passes by', !(await tip()));
  await sleep(500);
  let t = await tip();
  const b = await p.$eval(sel(1), e => e.getBoundingClientRect().toJSON());
  r.check('tip: resting on an icon button shows its label under it', t?.text === 'Copy link' && t.hidden === 'true' && t.box.top >= b.bottom && t.box.top < b.bottom + 12, JSON.stringify(t));
  await p.hover(sel(2)); await sleep(150);
  t = await tip(); r.check('tip: the next one along shows at once', t?.text === 'Edit', JSON.stringify(t));
  await p.keyboard.press('Escape'); await sleep(50);
  r.check('tip: Escape hides it', !(await tip()));
  await p.mouse.move(5, 5); await sleep(200);
  await p.focus(sel(1)); await p.keyboard.press('Tab'); await sleep(80);
  t = await tip(); r.check('tip: keyboard focus shows it', t?.text === 'Edit', JSON.stringify(t));
  await p.keyboard.press('Enter'); await sleep(80);
  r.check('tip: pressing the button hides it', !(await tip()));
  await p.hover(sel(6)); await sleep(600);
  r.check('tip: a button that shows its word gets none', !(await tip()), JSON.stringify(await tip()));
  await p.setViewport({width: 560, height: 800}); await sleep(150); await p.evaluate(() => document.getElementById('icon-buttons').scrollIntoView()); await p.mouse.move(5, 5); await sleep(500); await p.hover(sel(6)); await sleep(650);
  t = await tip(); r.check('tip: the same button names itself once the word is gone', t?.text === 'Search', JSON.stringify(t));
  const name = await p.$eval(sel(6), e => [e.offsetWidth, e.offsetHeight, e.textContent.trim()]);
  r.check('collapse: icon only, square, and the word is still its name', name[0] === name[1] && name[2] === 'Search', JSON.stringify(name));
  await done(p, 'tips');
  const f = await page('/ui/examples/patterns/', {width: 390, height: 844, touch: true});
  await f.evaluate(() => document.getElementById('icon-buttons').scrollIntoView()); await sleep(200);
  await f.tap(sel(1)); await sleep(650);
  r.check('tip: a tap shows none', !(await f.evaluate(() => document.querySelector('.ui-tooltip:popover-open'))));
  await done(f, 'tips, touch');
});

// ---------- 5. stepper ----------
jobs.push(async () => {
  const p = await page(SHED, {width: 1440});
  const seen = await p.evaluate(() => {
    const g = document.querySelector('[data-ui-stepper]'), [less, more] = g.querySelectorAll('[data-step]'), out = g.querySelector('output'), got = [];
    g.addEventListener('ui:change', e => got.push([e.detail.value, e.detail.step]));
    more.click(); for (let i = 0; i < 9; i++) less.click();
    return {got: got.length, first: got[0], last: got.at(-1), shown: out.textContent, off: less.getAttribute('aria-disabled'), badge: g.closest('.ui-row').querySelector('.ui-badge').textContent};
  });
  r.check('stepper: counts, says the step, and stops at the end', seen.got === 8 && String(seen.first) === '7,1' && String(seen.last) === '0,-1' && seen.shown === '0' && seen.off === 'true' && seen.badge === 'None left', JSON.stringify(seen));
  await done(p, 'stepper');
});

await pool(jobs);
await browser.close(); server.close();
for (const i of r.items) if (!i.pass) console.log('FAIL', i.name, '—', i.detail);
console.log(`${r.items.length - r.failed.length}/${r.items.length} checks passed`);
process.exit(r.failed.length ? 1 : 0);
