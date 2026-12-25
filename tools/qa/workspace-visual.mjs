// Development-only. Run from the repository root. --update rewrites current PNGs, never before/.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {ROOT, launch, serve} from './lib.mjs';

const dir = join(ROOT, 'design/workspace');
const update = process.argv.includes('--update');
const failures = [];
const {server, origin} = await serve();
const browser = await launch();
const widths = [[320,640],[390,844],[768,900],[1440,900]];

async function capture(page, name, fullPage = false) {
  const file = join(dir, name + '.png');
  const png = await page.screenshot({fullPage});
  if (update) return writeFile(file, png);
  const baseline = await readFile(file);
  if (png.equals(baseline)) return;
  // Chromium can round a few antialiased edges by one channel level between frames.
  const mismatch = await page.evaluate(async sources => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const [a, b] = await Promise.all(sources.map(async src => {
      const bytes = Uint8Array.from(atob(src), c => c.charCodeAt(0));
      return createImageBitmap(new Blob([bytes], {type:'image/png'}));
    }));
    if (a.width !== b.width || a.height !== b.height) return true;
    canvas.width = a.width;
    canvas.height = a.height;
    const [first, second] = [a,b].map(img => {
      context.drawImage(img,0,0);
      return context.getImageData(0,0,img.width,img.height).data;
    });
    return first.some((channel,i) => Math.abs(channel - second[i]) > 2);
  }, [png.toString('base64'),baseline.toString('base64')]);
  if (mismatch) {
    // Preserve the reference for side-by-side inspection. Font rasterization can vary by host.
    const diff = join(ROOT, 'tools/qa/node_modules/.visual-review');
    await mkdir(diff, {recursive:true});
    await writeFile(join(diff, name + '.png'), png);
    failures.push(name);
  }
}

try {
  const p = await browser.newPage();
  const problems = [];
  p.on('pageerror', error => problems.push(error.message));
  p.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  for (const [width,height] of widths) {
    await p.setViewport({width,height,hasTouch:width < 768,isMobile:width < 768});
    for (const state of ['settings','menu','connections','apps','home']) {
      const route = state === 'menu' ? 'apps' : state;
      await p.mouse.move(0,0);
      await p.goto('about:blank'); // cold navigation, no focus inherited from a hash transition
      await p.goto(origin + '/ui/examples/workspace/#' + route);
      await p.waitForFunction(r => document.querySelector('h1')?.textContent.toLowerCase() === r, {}, route);
      await p.evaluate(() => document.fonts.ready);
      if (state === 'menu') {
        await p.focus('[data-ui-menu="actions-calendar"]');
        await p.keyboard.press('Enter');
        await p.waitForSelector('[role=menu]:popover-open');
        assert.equal(await p.evaluate(() => document.activeElement.textContent), 'New event');
        assert.ok(await p.evaluate(() => {
          const menu = document.querySelector('[role=menu]:popover-open').getBoundingClientRect();
          const trigger = document.querySelector('[aria-expanded=true]').getBoundingClientRect();
          return menu.left >= 0 && menu.right <= innerWidth && menu.top >= trigger.bottom &&
            menu.bottom <= innerHeight && Math.abs(menu.right - trigger.right) <= 1;
        }), 'Menu must stay on-screen and align to its trigger at ' + width);
      }
      await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await capture(p, state + '-' + width);
      if (state === 'apps') {
        for (const id of ['calendar','tasks']) {
          await p.click('[data-ui-menu="actions-' + id + '"]');
          await p.click('[role=menu]:popover-open [role=menuitem]:nth-child(2)');
        }
      }
      if (state === 'home') {
        assert.equal(await p.$$eval('[data-ui-menu]', nodes => nodes.length), 2);
        await p.evaluate(() => localStorage.clear());
      }
    }
    console.log(width, 'settings, menu, connections, apps and pinned home');
  }
  await p.setViewport({width:1440,height:900});
  await p.goto(origin + '/design/workspace/');
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode()));
  });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (update) await capture(p, 'board', true);
  assert.deepEqual(problems, []);
  assert.deepEqual(failures, [], 'Changed renders in tools/qa/node_modules/.visual-review: ' + failures.join(', '));
} finally { await browser.close(); server.close(); }
