// Standalone consumer of the documented bundle and automatic module loader.
import assert from 'node:assert/strict';
import {launch, serve} from './lib.mjs';

const {server, origin} = await serve();
let browser;
try {
  browser = await launch();
  for (const width of [320, 640, 1440]) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', res => {
      if (!res.ok() || new URL(res.url()).origin !== origin) errors.push(res.url());
    });
    await page.setViewport({width, height: 800, hasTouch: true});
    await page.goto(origin + '/tools/qa/handoff.html');
    await page.evaluate(async () => { await (await import('/ui/js/auto.js')).ready; });
    if (width === 640) {
      await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
      assert.equal(await page.$eval('html', el => getComputedStyle(el).zoom), '2');
    }
    const all = '[data-ui-select-all]';
    const clear = '[data-ui-select-clear]';
    const item = '[data-ui-select-item]';
    await page.tap('.ui-row-select');
    assert.equal(await page.$eval('[data-ui-count]', el => el.textContent), '3 selected');
    assert.ok(await page.evaluate(() => {
      const root = document.documentElement;
      return matchMedia('(pointer: coarse)').matches && root.scrollWidth <= root.clientWidth &&
        [...document.querySelectorAll('.ui-row-select, button')].filter(el => el.offsetWidth)
          .every(el => el.offsetHeight >= 44 && el.offsetWidth >= 44);
    }));
    await page.tap(clear);
    assert.ok(await page.$eval(all, el => !el.checked && el.parentElement.offsetHeight >= 44 &&
      el.parentElement.offsetWidth >= 44));
    await page.focus(item);
    await page.keyboard.press('Space');
    assert.ok(await page.$eval(all, el => el.indeterminate));
    await page.keyboard.press('Escape');
    assert.ok(await page.$eval(item, el => !el.checked && el === document.activeElement));
    const rows = await page.$$(item);
    await rows[0].click();
    await page.keyboard.down('Shift');
    await rows[2].click();
    await page.keyboard.up('Shift');
    assert.equal(await page.$$eval('[data-ui-select-item]:checked', els => els.length), 3);
    await page.keyboard.press('Escape');
    await page.focus(all);
    await page.keyboard.press('Space');
    assert.ok(await page.$eval(clear, el => el === document.activeElement && el.matches(':focus-visible')));
    await page.keyboard.press('Enter');
    assert.ok(await page.$eval(all, el => !el.checked && el === document.activeElement));
    assert.deepEqual(errors, []);
    console.log('Reading list passed at', width, 'px');
    await page.close();
  }
} finally {
  try { await browser?.close(); } finally { server.close(); }
}
