// Checks and screenshots for the v2 additions: the media example and the patterns catalog, in the
// three looks, light and dark, at phone and desktop widths. Development only, like run.mjs.
//   cd tools/qa && npm ci && node v2.mjs [--shots DIR] [--only media|patterns]
import {mkdir} from 'node:fs/promises';
import {serve, launch, sleep, Results} from './lib.mjs';

const args = process.argv.slice(2);
const shotDir = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
if (shotDir) await mkdir(shotDir, {recursive: true});
const r = new Results();
const {server, origin} = await serve();
const browser = await launch();

async function page(path, {width, height, phone = false, scheme = 'dark'}) {
  const p = await browser.newPage();
  p.problems = [];
  p.on('console', m => { if (m.type() === 'error') p.problems.push(`console: ${m.text()}`); });
  p.on('pageerror', e => p.problems.push(`pageerror: ${e.message}`));
  p.on('requestfailed', q => p.problems.push(`requestfailed: ${q.url()}`));
  await p.evaluateOnNewDocument(() => { try { localStorage.removeItem('ui-prefs'); } catch {} });
  await p.setViewport({width, height, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone});
  await p.emulateMediaFeatures([{name: 'prefers-color-scheme', value: scheme}]);
  await p.goto(origin + path, {waitUntil: 'networkidle0'});
  await sleep(450);
  return p;
}
async function overflow(p, label) {
  const o = await p.evaluate(() => {
    const cw = document.documentElement.clientWidth;
    const bad = [...document.querySelectorAll('body *')].filter(e => {
      if (e.closest('.ui-scroller, .ui-quickpicks, .ui-moods, .ui-chips, pre, [popover], dialog:not([open]), .ui-skip, [hidden], .ui-cover-header')) return false;
      const b = e.getBoundingClientRect();
      return b.width && (b.right > cw + 1 || b.left < -1);
    });
    return {scroll: document.documentElement.scrollWidth - cw, bad: bad.slice(0, 4).map(e => e.tagName.toLowerCase() + '.' + [...e.classList].join('.'))};
  });
  r.check(`no horizontal overflow: ${label}`, o.scroll <= 0 && !o.bad.length, JSON.stringify(o));
}
const shot = async (p, name) => { if (shotDir) await p.screenshot({path: `${shotDir}/${name}.png`}); };
const clean = (p, label) => r.check(`no console errors: ${label}`, !p.problems.length, p.problems.join(' | '));

const LOOKS = ['expressive', 'glass', 'material'];
const PHONE = {width: 390, height: 844, phone: true}, DESK = {width: 1440, height: 900};

if (only !== 'patterns') for (const look of LOOKS) for (const scheme of ['dark', 'light']) {
  const tag = `${look}-${scheme}`;
  // desktop: home with the now bar and the aside open
  let p = await page(`/ui/examples/media/?look=${look}&play=1&open=aside&panel=lyrics`, {...DESK, scheme});
  await overflow(p, `media desktop ${tag}`);
  const d = await p.evaluate(() => ({
    rail: getComputedStyle(document.querySelector('.ui-rail')).display !== 'none',
    aside: getComputedStyle(document.getElementById('aside')).display !== 'none',
    bar: !document.getElementById('now-bar').hidden, lyric: !!document.querySelector('#aside-lyrics [aria-current="true"]'),
    tabbar: getComputedStyle(document.querySelector('.ui-tabbar')).display === 'none',
  }));
  r.check(`media desktop ${tag}: rail, aside with a current lyric line, now bar, no tab bar`, Object.values(d).every(Boolean), JSON.stringify(d));
  await shot(p, `media-desktop-${tag}-home`);
  await p.evaluate(() => { location.hash = '#library'; }); await sleep(250);
  await shot(p, `media-desktop-${tag}-library`);
  await p.evaluate(() => { location.hash = '#artist/harbor'; }); await sleep(400);
  await shot(p, `media-desktop-${tag}-artist`);
  clean(p, `media desktop ${tag}`);
  await p.close();
  p = await page(`/ui/examples/media/?look=${look}&play=1&open=player`, {...DESK, scheme});
  await shot(p, `media-desktop-${tag}-player`);
  clean(p, `media desktop player ${tag}`); await p.close();
  p = await page(`/ui/examples/media/?look=${look}&open=settings`, {...DESK, scheme});
  await shot(p, `media-desktop-${tag}-settings`);
  await p.click('#set-speed'); await sleep(350);
  const menu = await p.evaluate(() => { const m = document.querySelector('.ui-choice'); return m && {open: m.matches(':popover-open'), n: m.querySelectorAll('[role=menuitemradio]').length, focus: document.activeElement?.getAttribute('aria-checked')}; });
  r.check(`media desktop ${tag}: speed row opens a checkmark menu on the current value`, menu && menu.open && menu.n === 6 && menu.focus === 'true', JSON.stringify(menu));
  await shot(p, `media-desktop-${tag}-choice`);
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await sleep(200);
  const val = await p.$eval('#set-speed .ui-setting-value', el => el.textContent);
  r.check(`media desktop ${tag}: the pick updates the row`, val === '1.25×', val);
  clean(p, `media settings ${tag}`); await p.close();

  // phone
  p = await page(`/ui/examples/media/?look=${look}&play=1`, {...PHONE, scheme});
  await overflow(p, `media phone ${tag}`);
  const m = await p.evaluate(() => {
    const bar = document.getElementById('now-bar').getBoundingClientRect(), tab = document.querySelector('.ui-tabbar').getBoundingClientRect();
    return {above: bar.bottom <= tab.top + 1, seekHidden: getComputedStyle(document.querySelector('.ui-now-seek')).display === 'none', rail: getComputedStyle(document.querySelector('.ui-rail')).display === 'none'};
  });
  r.check(`media phone ${tag}: mini player above the tab bar, rail hidden`, Object.values(m).every(Boolean), JSON.stringify(m));
  await shot(p, `media-phone-${tag}-home`);
  for (const v of ['search', 'library']) { await p.evaluate(h => { location.hash = '#' + h; }, v); await sleep(250); await shot(p, `media-phone-${tag}-${v}`); }
  await p.evaluate(() => { location.hash = '#artist/velvet'; }); await sleep(400);
  await overflow(p, `media phone artist ${tag}`);
  await shot(p, `media-phone-${tag}-artist`);
  await p.tap('.ui-now-title'); await sleep(550);
  r.check(`media phone ${tag}: tapping the mini player opens the full-screen player`, await p.evaluate(() => document.getElementById('player').open));
  await shot(p, `media-phone-${tag}-player`);
  await p.tap('#tile-sleep'); await sleep(500);
  const inside = await p.evaluate(() => !!document.querySelector('#player .ui-choice:popover-open'));
  r.check(`media phone ${tag}: the sleep menu opens over the player as a sheet`, inside);
  await shot(p, `media-phone-${tag}-sleep`);
  await p.keyboard.press('Escape'); await sleep(250);
  r.check(`media phone ${tag}: Escape closes the menu and keeps the player`, await p.evaluate(() => !document.querySelector('.ui-choice') && document.getElementById('player').open));
  await p.tap('[data-ppanel="lyrics"]'); await sleep(400);
  await shot(p, `media-phone-${tag}-lyrics`);
  clean(p, `media phone ${tag}`); await p.close();
  p = await page(`/ui/examples/media/?look=${look}&open=settings`, {...PHONE, scheme});
  await overflow(p, `media phone settings ${tag}`);
  await shot(p, `media-phone-${tag}-settings`);
  clean(p, `media phone settings ${tag}`); await p.close();
  p = await page(`/ui/examples/media/?look=${look}&play=1`, {width: 320, height: 640, phone: true, scheme});
  await overflow(p, `media 320 ${tag}`); await p.close();
}

if (only !== 'media') for (const look of LOOKS) for (const scheme of ['dark', 'light']) {
  const tag = `${look}-${scheme}`;
  for (const [size, vp] of [['desktop', DESK], ['phone', PHONE]]) {
    const p = await page(`/ui/examples/patterns/?look=${look}`, {...vp, scheme});
    await overflow(p, `patterns ${size} ${tag}`);
    const codes = await p.evaluate(() => [...document.querySelectorAll('code[data-code]')].filter(c => c.textContent.length < 20).map(c => c.dataset.code));
    r.check(`patterns ${size} ${tag}: every code block shows its source`, !codes.length, codes.join(', '));
    if (shotDir) for (const id of await p.evaluate(() => [...document.querySelectorAll('main section[id]')].map(s => s.id))) {
      await p.evaluate(s => document.getElementById(s).scrollIntoView({block: 'start'}), id); await sleep(150);
      await shot(p, `patterns-${size}-${tag}-${id}`);
    }
    clean(p, `patterns ${size} ${tag}`); await p.close();
  }
}

await browser.close(); server.close();
for (const i of r.items) if (!i.pass) console.log('FAIL', i.name, '—', i.detail);
console.log(`${r.items.length - r.failed.length}/${r.items.length} checks passed`);
process.exit(r.failed.length ? 1 : 0);
