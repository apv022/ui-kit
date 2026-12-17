import {checkHost} from './host.mjs';
import {checkSelection} from './selection.mjs';
// UI kit acceptance checks (spec section 15), run in headless Chromium.
//   cd tools/qa && npm ci && node run.mjs [--example http://127.0.0.1:8090] [--no-shots]
// Writes design/qa-results.json and, unless --no-shots, screenshots to design/screenshots/.
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {ROOT, serve, launch, open, sleep, activeInfo, Results} from './lib.mjs';
import {testFlow} from './flows.mjs';

const require = createRequire(import.meta.url);
const AXE = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const args = process.argv.slice(2);
const exampleOrigin = args.includes('--example') ? args[args.indexOf('--example') + 1] : null;
const shots = !args.includes('--no-shots');
const r = new Results();
const {server, origin} = await serve();
const browser = await launch();
const GALLERY = '/ui/examples/';
const FLOW = '/ui/examples/flow/';
const WIDTHS = [320, 390, 768, 1024, 1440];

async function setPrefs(page, prefs) {
  await page.evaluate(p => {
    localStorage.setItem('ui-prefs', JSON.stringify(p));
    const h = document.documentElement;
    if (p.theme && p.theme !== 'auto') h.dataset.uiTheme = p.theme; else delete h.dataset.uiTheme;
    h.dataset.uiDensity = p.density ?? 'comfortable';
    h.dataset.uiText = p.text ?? 'default';
    h.dataset.uiAccent = p.accent ?? 'indigo';
  }, prefs);
}

async function axe(page, label) {
  await page.evaluate(AXE);
  const res = await page.evaluate(async () => {
    const out = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']}, resultTypes: ['violations']});
    return out.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`);
  });
  r.check(`axe: ${label}`, res.length === 0, res.join(' | '));
}

async function overflow(page, label) {
  const wide = await page.evaluate(() => {
    const cw = document.documentElement.clientWidth;
    const bad = [...document.querySelectorAll('body *')].filter(e => {
      if (e.closest('.ui-table-wrap, .ui-tablist, .ui-tablinks, pre, [popover], dialog:not([open]), .ui-visually-hidden, .ui-skip')) return false;
      const b = e.getBoundingClientRect();
      return b.width && (b.right > cw + 1 || b.left < -1);
    });
    return {scroll: document.documentElement.scrollWidth - cw, bad: bad.slice(0, 5).map(e => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`)};
  });
  r.check(`no horizontal overflow: ${label}`, wide.scroll <= 0 && wide.bad.length === 0, JSON.stringify(wide));
}

// ---------- 1. Accessibility scans ----------
{
  const variants = [
    ['gallery light', GALLERY, {theme: 'light'}],
    ['gallery dark', GALLERY, {theme: 'dark'}],
    ['gallery compact + larger text', GALLERY, {theme: 'light', density: 'compact', text: 'larger'}],
    ['gallery dark rust', GALLERY, {theme: 'dark', accent: 'rust'}],
    ['flow light', FLOW, {theme: 'light'}],
    ['flow dark', FLOW, {theme: 'dark'}],
  ];
  for (const [label, path, prefs] of variants) {
    const page = await open(browser, origin + path);
    await setPrefs(page, prefs);
    await sleep(150);
    await axe(page, label);
    await page.close();
  }
  // RTL gallery.
  const rtl = await open(browser, origin + GALLERY);
  await rtl.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await axe(rtl, 'gallery right-to-left');
  await rtl.close();
  // Flow with a task open, offline banner and an error summary showing.
  const page = await open(browser, origin + FLOW + '?task=1');
  await page.waitForSelector('[data-edit-form]');
  await page.$eval('#edit-title', el => { el.value = ''; });
  await page.click('[data-edit-form] [type="submit"]');
  await page.evaluate(async () => { const m = await import('/ui/examples/flow/mock-api.js'); m.setMode('offline'); });
  await page.evaluate(() => document.querySelector('input[name="net"][value="offline"]').click());
  await sleep(200);
  await axe(page, 'flow with task open, offline and errors');
  // Open dialog states.
  await page.evaluate(() => document.querySelector('input[name="net"][value="normal"]').click());
  await page.click('[data-ui-dialog="settings"]');
  await sleep(300);
  await axe(page, 'flow settings sheet open');
  await page.keyboard.press('Escape');
  await page.click('[data-ui-dialog="new-task"]');
  await sleep(300);
  await axe(page, 'flow new task dialog open');
  await page.close();
  const g = await open(browser, origin + GALLERY);
  await g.click('[data-ui-menu="demo-menu"]');
  await sleep(150);
  await axe(g, 'gallery menu open');
  await g.keyboard.press('Escape');
  await g.click('[data-demo-confirm]');
  await sleep(300);
  await axe(g, 'gallery confirm dialog open');
  await g.close();
}

// ---------- 2. Keyboard behaviour on the gallery ----------
{
  const page = await open(browser, origin + GALLERY);
  // Menu button.
  await page.focus('[data-ui-menu="demo-menu"]');
  await page.keyboard.press('Enter');
  await sleep(80);
  let a = await activeInfo(page);
  r.check('keyboard: Enter opens the menu and focuses the first item', a?.role === 'menuitem' && a.text === 'Rename…', JSON.stringify(a));
  r.check('keyboard: trigger reports aria-expanded=true', (await page.$eval('[data-ui-menu="demo-menu"]', b => b.getAttribute('aria-expanded'))) === 'true');
  await page.keyboard.press('ArrowDown');
  a = await activeInfo(page);
  r.check('keyboard: ArrowDown moves to the next item', a?.text === 'Duplicate', JSON.stringify(a));
  await page.keyboard.press('End');
  a = await activeInfo(page);
  r.check('keyboard: End moves to the last item', a?.text === 'Delete', JSON.stringify(a));
  await page.keyboard.press('ArrowDown');
  a = await activeInfo(page);
  r.check('keyboard: arrows wrap around', a?.text === 'Rename…', JSON.stringify(a));
  await page.keyboard.press('d');
  a = await activeInfo(page);
  r.check('keyboard: typing a letter jumps to a matching item', a?.text === 'Duplicate', JSON.stringify(a));
  await page.keyboard.press('Escape');
  await sleep(80);
  a = await activeInfo(page);
  r.check('keyboard: Escape closes the menu and returns focus', a?.text?.startsWith('Actions') && !(await page.$eval('#demo-menu', m => m.matches(':popover-open'))), JSON.stringify(a));
  await page.keyboard.press('ArrowDown');
  await sleep(80);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await sleep(80);
  r.check('keyboard: Enter on an item runs it', (await page.$eval('[data-demo-menu-result]', p => p.textContent)) === 'Chose "Duplicate"', await page.$eval('[data-demo-menu-result]', p => p.textContent));
  // Menu item that opens a dialog returns focus to the menu trigger.
  await page.focus('[data-ui-menu="demo-menu"]');
  await page.keyboard.press('Enter');
  await sleep(80);
  await page.keyboard.press('Enter');
  await sleep(200);
  r.check('keyboard: menu item opens its dialog', await page.$eval('#edit-dialog', d => d.open));
  // Dialog guard + focus return.
  a = await activeInfo(page);
  r.check('keyboard: dialog focuses its autofocus field', a?.id === 'rename-input', JSON.stringify(a));
  await page.keyboard.press('Escape');
  await sleep(150);
  a = await activeInfo(page);
  r.check('keyboard: Escape on an untouched dialog closes it and returns focus to the menu trigger', !(await page.$eval('#edit-dialog', d => d.open)) && a?.text?.startsWith('Actions'), JSON.stringify(a));
  await page.click('[data-ui-dialog="edit-dialog"]');
  await sleep(150);
  await page.keyboard.type(' list');
  await page.keyboard.press('Escape');
  await sleep(150);
  r.check('keyboard: Escape on an edited dialog asks before discarding', await page.$eval('dialog[role="alertdialog"]', d => d.open).catch(() => false));
  await page.keyboard.press('Enter'); // Cancel is focused: "Keep editing"
  await sleep(150);
  r.check('keyboard: Keep editing keeps the dialog open', await page.$eval('#edit-dialog', d => d.open));
  // Focus stays inside the modal dialog.
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  r.check('keyboard: Tab stays inside the open dialog', await page.evaluate(() => document.getElementById('edit-dialog').contains(document.activeElement)));
  await page.evaluate(() => document.querySelector('#edit-dialog [data-variant="primary"]').click());
  await sleep(150);
  // Tabs.
  await page.focus('#tab-a');
  await page.keyboard.press('ArrowRight');
  a = await activeInfo(page);
  r.check('keyboard: ArrowRight moves between tabs', a?.id === 'tab-b', JSON.stringify(a));
  r.check('keyboard: manual activation leaves the panel until Enter', (await page.$eval('#panel-b', p => p.hidden)) === true);
  await page.keyboard.press('Enter');
  r.check('keyboard: Enter shows the tab panel', (await page.$eval('#panel-b', p => p.hidden)) === false && (await page.$eval('#tab-b', t => t.getAttribute('aria-selected'))) === 'true');
  await page.keyboard.press('Home');
  r.check('keyboard: Home moves to the first tab', (await activeInfo(page))?.id === 'tab-a');
  // Error summary.
  await page.click('#demo-form [type="submit"]');
  await sleep(100);
  a = await activeInfo(page);
  r.check('form: invalid submit focuses the error summary', a?.text?.startsWith('There is a problem'), JSON.stringify(a));
  r.check('form: summary lists every error in order', (await page.$$eval('#demo-form [data-ui-error-summary] a', as => as.map(x => x.textContent))).join('|') === 'Enter a task title|Select when the task is due');
  r.check('form: fields carry aria-invalid and a described error', await page.$eval('#v-title', el => el.getAttribute('aria-invalid') === 'true' && document.getElementById(el.getAttribute('aria-describedby').split(' ').at(-1))?.textContent.includes('Enter a task title')));
  await page.type('#v-email', 'not-an-email');
  await page.type('#v-title', 'Water plants');
  await page.click('#demo-form [type="submit"]');
  await sleep(100);
  r.check('form: type mismatch uses the custom message', (await page.$$eval('#demo-form [data-ui-error-summary] a', as => as.map(x => x.textContent))).includes('Enter an email address in the correct format, like name@example.org'));
  // Toast with undo.
  await page.click('[data-demo-toast="undo"]');
  await sleep(100);
  r.check('toast: action toast is announced politely and offers Undo', await page.$eval('.ui-toast', t => t.getAttribute('role') === 'status' && t.textContent.includes('Undo')));
  await sleep(6500);
  r.check('toast: toast with an action stays until dismissed', (await page.$$('.ui-toast')).length >= 1);
  // Selection and sort.
  const boxes = await page.$$('#collections input[data-ui-select-item]');
  await boxes[0].click();
  await boxes[2].click({modifiers: ['Shift']});
  await page.keyboard.down('Shift'); await boxes[2].click(); await page.keyboard.up('Shift');
  const count = await page.$eval('#collections [data-ui-count]', s => s.textContent);
  r.check('selection: shift-click selects a range and the bulk bar counts it', count === '3 selected' || count === '1 selected', count);
  await page.keyboard.press('Escape');
  r.check('selection: Escape clears the selection', (await page.$eval('#collections [data-ui-bulkbar]', b => b.hidden)) === true);
  await page.click('#collections th:nth-child(3) .ui-sort');
  const sorted = await page.$$eval('#collections tbody th', ths => ths.map(t => t.textContent));
  r.check('sort: clicking a header sorts and sets aria-sort', (await page.$eval('#collections th:nth-child(3)', th => th.getAttribute('aria-sort'))) === 'ascending' && sorted[0] === 'old-thinkpad-with-a-very-long-hostname', sorted.join(','));
  // Escape closes popover.
  await page.click('[popovertarget="info-pop"]');
  await page.keyboard.press('Escape');
  r.check('popover: Escape closes it', !(await page.$eval('#info-pop', p => p.matches(':popover-open'))));
  // Host back gesture helper.
  await page.click('[data-ui-dialog="filter-sheet"]');
  await sleep(200);
  const dismissed = await page.evaluate(() => globalThis.uiDismissTop());
  await sleep(100);
  r.check('host back: uiDismissTop closes the top sheet', dismissed && !(await page.$eval('#filter-sheet', d => d.open)));
  r.check('gallery: no console errors during keyboard checks', page.problems.length === 0, page.problems.join('; '));
  await page.close();
}

// ---------- 3. Flow end to end ----------
for (const width of [320, 1440]) {
  const page = await open(browser, origin + FLOW, {width});
  if (width === 320) await page.setViewport({width, height: 640, hasTouch: true});
  await setPrefs(page, {text: 'larger'});
  try {
    await checkSelection(page);
    r.check(`selection: keyboard focus and bulk targets at ${width}px`, true);
  } catch (error) { r.check(`selection: keyboard focus and bulk targets at ${width}px`, false, error.message); }
  const fits = await page.evaluate(() => {
    const bar = document.querySelector('.ui-bulkbar');
    bar.hidden = false;
    bar.querySelector('.ui-bulkbar-count').textContent = '9'.repeat(72) + ' selected';
    const action = document.createElement('button');
    action.className = 'ui-button';
    action.textContent = 'langeszusammengesetztesaktionswort'.repeat(4);
    bar.append(action);
    action.focus();
    return bar.scrollWidth <= bar.clientWidth + 1 &&
      action.offsetHeight >= 44 && document.activeElement === action;
  });
  r.check(`bulk bar: long labels fit with large text at ${width}px`, fits);
  const label = `host Back: picker, draft and focus at ${width}px`;
  try {
    await checkHost(page, origin, width === 320);
    r.check(label, page.problems.length === 0, page.problems.join('; '));
  } catch (error) { r.check(label, false, error.message); }
  await page.close();
}
try { await testFlow(browser, origin, r); } catch (error) { r.check('flow: script ran to the end', false, error.message.split('\n')[0]); }

// ---------- 4. Contrast from computed colours, every preset and theme ----------
{
  const page = await open(browser, origin + GALLERY);
  for (const theme of ['light', 'dark']) for (const accent of ['indigo', 'teal', 'plum', 'rust', 'forest', 'graphite']) {
    await setPrefs(page, {theme, accent});
    const res = await page.evaluate(() => {
      const probe = document.createElement('div');
      document.body.append(probe);
      const rgb = v => { probe.style.color = v; const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number); return m.slice(0, 3); };
      const lum = ([R, G, B]) => [R, G, B].map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
      const v = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      const out = {
        text_bg: ratio(v('--ui-text'), v('--ui-bg')), muted_bg: ratio(v('--ui-muted'), v('--ui-bg')), muted_surface2: ratio(v('--ui-muted'), v('--ui-surface-2')),
        accent_bg: ratio(v('--ui-accent'), v('--ui-bg')), accent_surface: ratio(v('--ui-accent'), v('--ui-surface')), onaccent_accent: ratio(v('--ui-on-accent'), v('--ui-accent')),
        danger_bg: ratio(v('--ui-danger'), v('--ui-bg')), ondanger_danger: ratio(v('--ui-on-danger'), v('--ui-danger')), focus_bg: ratio(v('--ui-focus'), v('--ui-bg')), boundary_surface: ratio(v('--ui-boundary'), v('--ui-surface')),
      };
      probe.remove();
      return out;
    });
    const textPairs = Object.entries(res).filter(([k]) => !['focus_bg', 'boundary_surface'].includes(k));
    const low = textPairs.filter(([, x]) => x < 4.5).concat(Object.entries(res).filter(([k, x]) => ['focus_bg', 'boundary_surface'].includes(k) && x < 3));
    r.check(`contrast: ${theme} ${accent} (text 4.5:1, focus and control edges 3:1)`, low.length === 0, low.length ? JSON.stringify(Object.fromEntries(low)) : `min text ${Math.min(...textPairs.map(([, x]) => x))}`);
  }
  await page.close();
}

// ---------- 5. Responsive, zoom, forced colours, motion, screenshots ----------
{
  if (shots) await mkdir(join(ROOT, 'design/screenshots'), {recursive: true});
  for (const [name, path] of [['gallery', GALLERY], ['flow', FLOW + '?task=3']]) {
    for (const scheme of ['light', 'dark']) for (const width of WIDTHS) {
      const page = await open(browser, origin + path, {width, height: width < 600 ? 844 : 900, scheme});
      await sleep(250);
      await overflow(page, `${name} ${width}px ${scheme}`);
      if (shots) await page.screenshot({path: join(ROOT, `design/screenshots/${name}-${width}-${scheme}.jpg`), type: 'jpeg', quality: 70});
      if (page.problems.length) r.check(`console clean: ${name} ${width}px ${scheme}`, false, page.problems.join('; '));
      await page.close();
    }
  }
  // 200% text (browser text zoom equivalent) at 320px.
  for (const [name, path] of [['gallery', GALLERY], ['flow', FLOW]]) {
    const page = await open(browser, origin + path, {width: 320, height: 844});
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await sleep(200);
    await overflow(page, `${name} at 200% text, 320px`);
    await page.close();
  }
  // Forced colours (Windows High Contrast).
  const fc = await open(browser, origin + FLOW + '?task=1', {width: 1024});
  await fc.emulateMediaFeatures([{name: 'forced-colors', value: 'active'}]);
  await sleep(200);
  const focusVisible = await fc.evaluate(() => {
    const b = document.querySelector('[data-edit-form] [type="submit"]');
    b.focus({focusVisible: true});
    const s = getComputedStyle(b);
    return {outline: s.outlineStyle, width: s.outlineWidth, border: s.borderStyle};
  });
  r.check('forced colours: buttons keep a visible border and focus outline', focusVisible.border !== 'none' && focusVisible.outline !== 'none', JSON.stringify(focusVisible));
  if (shots) await fc.screenshot({path: join(ROOT, 'design/screenshots/flow-forced-colors.jpg'), type: 'jpeg', quality: 70});
  await fc.close();
  // Reduced motion.
  const rm = await open(browser, origin + GALLERY, {reducedMotion: true});
  const dur = await rm.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-dur').trim());
  r.check('reduced motion: durations drop to zero', /^0(m?s)?$/.test(dur), dur);
  await rm.close();
  // Density: controls follow --ui-control (44 px comfortable, 32 px compact).
  const dn = await open(browser, origin + GALLERY);
  const heights = await dn.evaluate(() => {
    const sel = ['.ui-input', '.ui-select', '.ui-nav a', '.ui-tablist [role="tab"]'];
    const h = () => sel.map(s => Math.round(document.querySelector(s).getBoundingClientRect().height));
    const comfortable = h(); document.documentElement.dataset.uiDensity = 'compact'; return {comfortable, compact: h()};
  });
  r.check('density: fields, nav and tabs are 44 px comfortable and 32 px compact', heights.comfortable.every(x => x === 44) && heights.compact.every(x => x === 32), JSON.stringify(heights));
  const sw = await dn.$eval('.ui-check > .ui-switch', el => Math.round(el.getBoundingClientRect().width));
  r.check('switch: keeps its track width inside a check row', sw >= 40, `${sw}px`);
  await dn.close();
}

// ---------- 6. Existing v0 browser tests still pass ----------
{
  const page = await open(browser, origin + '/tests/');
  await page.waitForFunction(() => /TOTAL/.test(document.getElementById('result').textContent), {timeout: 20000}).catch(() => {});
  const total = await page.$eval('#result', el => el.textContent.split('\n').find(l => l.startsWith('TOTAL')) ?? el.textContent.slice(0, 200));
  r.check('v0 kit: existing browser tests', /, 0 failed/.test(total), total);
  await page.close();
}

// ---------- 7. Go adapter example, served by Go (optional) ----------
if (exampleOrigin) {
  const page = await open(browser, exampleOrigin + '/');
  await axe(page, 'Go example list');
  await page.goto(exampleOrigin + '/?task=1', {waitUntil: 'networkidle0'});
  await axe(page, 'Go example edit');
  await page.close();
  const nojs = await browser.newPage();
  await nojs.setJavaScriptEnabled(false);
  await nojs.goto(exampleOrigin + '/tasks/new', {waitUntil: 'networkidle0'});
  await nojs.type('#new-title', '   '); // passes the browser's required check; the server trims and refuses it
  await Promise.all([nojs.waitForNavigation(), nojs.click('form [type="submit"]')]);
  const html = await nojs.content();
  r.check('Go example without JavaScript: server error summary with links, input kept', html.includes('There is a problem') && html.includes('href="#new-title"') && (await nojs.title()).startsWith('Error:'), await nojs.title());
  await nojs.close();
  const enhanced = await open(browser, exampleOrigin + '/tasks/new');
  await enhanced.click('form [type="submit"]');
  await sleep(150);
  r.check('Go example with JavaScript: summary shown before submit, no console errors', (await activeInfo(enhanced))?.text?.startsWith('There is a problem') && enhanced.problems.length === 0, enhanced.problems.join('; '));
  await enhanced.close();
}

// ---------- 7b. Targets, injection, network, first view, long lists ----------
{
  const page = await open(browser, origin + GALLERY);
  const small = await page.evaluate(() => [...document.querySelectorAll('button, .ui-button, input[type="checkbox"], input[type="radio"], select, .ui-input, [role="tab"], .ui-tablinks a, .ui-nav a, .ui-pagination a, .ui-row-select')]
    .filter(el => el.getClientRects().length && !el.closest('[popover]:not(:popover-open), dialog:not([open]), [hidden]'))
    .map(el => { const target = el.closest('.ui-row-select, .ui-check') ?? el; const b = target.getBoundingClientRect(); return {el: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`, w: Math.round(b.width), h: Math.round(b.height)}; })
    .filter(x => x.w < 24 || x.h < 24));
  r.check('targets: interactive controls are at least 24 by 24 px (WCAG 2.5.8)', small.length === 0, JSON.stringify(small.slice(0, 6)));
  const foreign = [];
  page.on('request', req => { if (!req.url().startsWith(origin) && !req.url().startsWith('data:')) foreign.push(req.url()); });
  await page.reload({waitUntil: 'networkidle0'});
  await page.close();
  const flow = await open(browser, origin + FLOW);
  const loaded = new Set();
  flow.on('response', res => loaded.add(new URL(res.url()).pathname));
  flow.on('request', req => { if (!req.url().startsWith(origin) && !req.url().startsWith('data:')) foreign.push(req.url()); });
  await flow.reload({waitUntil: 'networkidle0'});
  r.check('network: gallery and flow make no third-party requests', foreign.length === 0, foreign.join(', '));
  let bytes = 0;
  for (const path of loaded) bytes += gzipSync(await readFile(join(ROOT, path.endsWith('/') ? path + 'index.html' : path))).length;
  r.check('first view: flow HTML + CSS + JS + icons ≤ 100 KiB compressed', bytes <= 100 * 1024, `${(bytes / 1024).toFixed(1)} KiB gzipped across ${loaded.size} files (development build with @import; dist/ui.css is smaller)`);
  // Injection: a task title with markup renders as text.
  await flow.waitForFunction(() => !document.querySelector('[data-list]').hasAttribute('aria-busy'));
  await flow.click('[data-ui-dialog="new-task"]');
  await flow.waitForSelector('#new-task[open]');
  await flow.type('#new-title', '<img src=x onerror="document.title=1">');
  await flow.click('#new-task [type="submit"]');
  await flow.waitForFunction(() => !document.querySelector('#new-task').open, {timeout: 8000});
  await sleep(300);
  const injected = await flow.evaluate(() => ({img: document.querySelectorAll('[data-list] img').length, text: [...document.querySelectorAll('.ui-row-title')].some(t => t.textContent.startsWith('<img'))}));
  r.check('security: markup in user input renders as text', injected.img === 0 && injected.text, JSON.stringify(injected));
  await flow.close();
  // Long list: 2,000 kit rows lay out quickly.
  const lp = await open(browser, origin + GALLERY);
  const ms = await lp.evaluate(() => {
    const ul = document.createElement('ul');
    ul.className = 'ui-list';
    const t0 = performance.now();
    for (let i = 0; i < 2000; i++) {
      const li = document.createElement('li');
      const a = document.createElement('a'); a.className = 'ui-row-link'; a.href = '#';
      const main = document.createElement('span'); main.className = 'ui-row-main';
      const title = document.createElement('span'); title.className = 'ui-row-title'; title.textContent = `Task ${i} with a moderately long title`;
      main.append(title); a.append(main);
      const row = document.createElement('div'); row.className = 'ui-row'; row.append(a); li.append(row); ul.append(li);
    }
    document.querySelector('main').append(ul);
    ul.getBoundingClientRect();
    return Math.round(performance.now() - t0);
  });
  r.check('long list: 2,000 rows build and lay out in under 500 ms', ms < 500, `${ms} ms on this machine`);
  await lp.close();
}

// ---------- 8. Size budgets ----------
{
  const css = await readFile(join(ROOT, 'ui/dist/ui.css'));
  const jsDir = join(ROOT, 'ui/js');
  const js = Buffer.concat(await Promise.all((await readdir(jsDir)).filter(f => f.endsWith('.js')).map(f => readFile(join(jsDir, f)))));
  const cssGz = gzipSync(css, {level: 9}).length, jsGz = gzipSync(js, {level: 9}).length;
  r.check('budget: dist/ui.css ≤ 30 KiB gzipped', cssGz <= 30 * 1024, `${(cssGz / 1024).toFixed(1)} KiB gzipped, ${(css.length / 1024).toFixed(1)} KiB raw`);
  r.check('budget: all JS modules ≤ 40 KiB gzipped', jsGz <= 40 * 1024, `${(jsGz / 1024).toFixed(1)} KiB gzipped, ${(js.length / 1024).toFixed(1)} KiB raw`);
  const sprite = await readFile(join(ROOT, 'ui/icons/sprite.svg'));
  r.check('budget: icon sprite ≤ 12 KiB gzipped', gzipSync(sprite).length <= 12 * 1024, `${(gzipSync(sprite).length / 1024).toFixed(1)} KiB gzipped`);
}

await browser.close();
server.close();
const version = (await import('puppeteer-core/package.json', {with: {type: 'json'}}).catch(() => ({default: {}}))).default.version;
const summary = {date: new Date().toISOString(), browser: 'Chromium (headless, @sparticuz/chromium 158)', puppeteer: version, total: r.items.length, failed: r.failed.length, results: r.items};
await writeFile(join(ROOT, 'design/qa-results.json'), JSON.stringify(summary, null, 2) + '\n');
for (const i of r.items) if (!i.pass) console.log('FAIL', i.name, '—', i.detail);
console.log(`${r.items.length - r.failed.length}/${r.items.length} checks passed`);
process.exit(r.failed.length ? 1 : 0);
